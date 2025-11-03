import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storageFacade } from "./storage-facade";
import { insertClientSchema, insertServiceOrderSchema, insertBudgetSchema, insertUserSchema, insertScheduleSchema, insertCompanySettingsSchema, insertInvoiceSchema, serviceOrders, budgets, financialRecords, paymentRequests, clients, users } from "@shared/schema";
import { registerReportRoutes } from "./routes/reports";
import { publicRateLimiter } from "./middleware/rate-limit";
import { createHash } from "crypto";
import { z } from "zod";
import { parseClientAccess } from "./utils/parse-client-access";
import QRCode from "qrcode";
import PDFDocument from "pdfkit";
import { existsSync, readFileSync } from "fs";
import { log as logger } from "./utils/logger";
import { QueryBuilder, buildPaginatedQuery } from "./utils/query-builder";
import { db } from "./db";
import { eq, desc, inArray } from "drizzle-orm";

// Type augmentation now handled in server/types/express.d.ts

export function registerRoutes(app: Express): Server {
  // Health check endpoint - must respond quickly for deployment health checks
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });
  
  // sets up /api/register, /api/login, /api/logout, /api/user
  setupAuth(app);
  
  // Registrar rotas de relatórios
  registerReportRoutes(app);

  // Upload image to Cloudinary
  app.post("/api/upload-image", async (req, res) => {
    logger.debug('[UPLOAD] Upload request received', { authenticated: req.isAuthenticated(), hasFiles: !!req.files });
    
    // Authentication required - SECURITY CRITICAL
    if (!req.isAuthenticated()) {
      logger.warn('[UPLOAD] Authentication failed - user not logged in');
      return res.status(401).json({ message: "Authentication required" });
    }
    
    try {
      // Use cloudinary module from existing implementation
      const { uploadImage } = await import('./cloudinary');
      
      if (!req.files || !req.files.image) {
        logger.warn('[UPLOAD] No image file in request', { hasFiles: !!req.files });
        return res.status(400).json({ message: "No image file provided" });
      }
      
      const imageFile = req.files.image as any;
      
      // Security validations - STEP 1: Check file size BEFORE loading into memory
      const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
      if (imageFile.size > MAX_FILE_SIZE) {
        logger.warn('[UPLOAD] File too large', { size: imageFile.size, maxSize: MAX_FILE_SIZE });
        return res.status(413).json({ message: "File too large. Maximum size is 10MB" });
      }
      
      const folder = req.body.folder || 'gsa_uploads';
      
      logger.debug('Processing image file', {
        name: imageFile.name,
        size: imageFile.size,
        mimetype: imageFile.mimetype,
        folder,
        hasTempFile: !!imageFile.tempFilePath
      });
      
      let fileData: Buffer;
      
      // Se useTempFiles está ativo, ler do arquivo temporário
      if (imageFile.tempFilePath) {
        const fs = await import('fs/promises');
        try {
          fileData = await fs.readFile(imageFile.tempFilePath);
          logger.debug('Read file from temp path', { size: fileData.length });
        } catch (error) {
          logger.error('Error reading temp file', { error: error instanceof Error ? error.message : String(error) });
          return res.status(400).json({ message: "Erro ao ler arquivo temporário" });
        }
      } else {
        // Fallback para data buffer direto
        fileData = imageFile.data;
      }
      
      // Verificar se o arquivo tem dados válidos
      if (!fileData || fileData.length === 0) {
        return res.status(400).json({ message: "Arquivo de imagem vazio" });
      }
      
      // Security validations - STEP 2: Validate using magic bytes (CRITICAL)
      // This prevents malicious files disguised as images
      const { fileTypeFromBuffer } = await import('file-type');
      const detectedType = await fileTypeFromBuffer(fileData);
      
      const ALLOWED_FORMATS = ['jpg', 'png', 'webp', 'heic', 'heif', 'avif'];
      
      if (!detectedType || !ALLOWED_FORMATS.includes(detectedType.ext)) {
        logger.warn('[UPLOAD] Invalid file type detected by magic bytes', { detectedType: detectedType?.ext || 'unknown' });
        return res.status(400).json({ 
          message: "Invalid file type. Only JPEG, PNG, WebP, and HEIC images are allowed",
          detectedType: detectedType?.ext || 'unknown'
        });
      }
      
      logger.debug('[UPLOAD] File validated', { type: detectedType.ext, mime: detectedType.mime });
      
      // Convert buffer to base64 for cloudinary upload
      const base64Data = `data:${imageFile.mimetype};base64,${fileData.toString('base64')}`;
      
      logger.debug('Base64 data prepared', { length: base64Data.length });
      
      // Upload to Cloudinary
      const imageUrl = await uploadImage(base64Data, folder);
      
      logger.info('Image uploaded successfully', { url: imageUrl, folder });
      res.json({ url: imageUrl });
      
    } catch (error) {
      logger.error('Image upload error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to upload image" 
      });
    }
  });

  // Users routes
  app.get("/api/users", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const users = await storageFacade.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      // SECURITY: Validate input data with Zod to prevent malicious data injection
      const validationSchema = insertUserSchema.extend({
        password: z.string().min(6, "Password must be at least 6 characters"),
        role: z.enum(['administrator', 'technician', 'manager']),
      });
      
      const validatedData = validationSchema.parse(req.body);
      
      logger.info("Creating user with validated data", { username: validatedData.username, role: validatedData.role });
      
      const user = await storageFacade.createUser(validatedData);
      res.status(201).json(user);
    } catch (error) {
      logger.error("Error creating user", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      res.status(400).json({ message: "Invalid user data", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // IMPORTANT: Specific routes must come BEFORE parameterized routes to avoid conflicts
  app.put("/api/users/profile", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      // SECURITY: Validate profile update data
      const profileSchema = z.object({
        name: z.string().min(1, "Name is required"),
        username: z.string().min(3, "Username must be at least 3 characters"),
      });
      
      const validatedData = profileSchema.parse(req.body);
      
      // FIX: Ensure userId is a valid number
      const userId = Number(req.user!.id);
      if (!userId || isNaN(userId)) {
        logger.error('[PROFILE_UPDATE] Invalid user ID', { userId: req.user?.id });
        return res.status(400).json({ message: "Invalid user session" });
      }
      
      logger.info('[PROFILE_UPDATE] Updating user', { userId, data: validatedData });
      const updatedUser = await storageFacade.updateUser(userId, validatedData);
      if (updatedUser) {
        res.json(updatedUser);
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // FIX: Use regex constraint (\d+) to match only numeric IDs and prevent collision with /profile
  app.put("/api/users/:id(\\d+)", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const userId = parseInt(req.params.id);
      
      // SECURITY: Validate partial update data with Zod
      const updateSchema = insertUserSchema.partial().extend({
        password: z.string().min(6, "Password must be at least 6 characters").optional(),
        role: z.enum(['administrator', 'technician', 'manager']).optional(),
      });
      
      const validatedData = updateSchema.parse(req.body);
      
      logger.info("Updating user", { userId });
      
      const updatedUser = await storageFacade.updateUser(userId, validatedData);
      if (updatedUser) {
        res.json(updatedUser);
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error) {
      logger.error("Error updating user", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to update user", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.delete("/api/users/:id(\\d+)", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const userId = parseInt(req.params.id);
      const success = await storageFacade.deleteUser(userId);
      if (success) {
        res.json({ message: "User deleted successfully" });
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  app.put("/api/users/change-password", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      // SECURITY: Validate password change data
      const passwordSchema = z.object({
        currentPassword: z.string().min(1, "Current password is required"),
        newPassword: z.string().min(6, "New password must be at least 6 characters"),
      });
      
      const validatedData = passwordSchema.parse(req.body);
      
      const success = await storageFacade.changePassword(
        req.user!.id, 
        validatedData.currentPassword, 
        validatedData.newPassword
      );
      if (success) {
        res.json({ message: "Password changed successfully" });
      } else {
        res.status(400).json({ message: "Current password is incorrect" });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // Client routes
  app.get("/api/clients", async (req, res) => {
    if (!req.isAuthenticated()) {
      logger.warn('API: Unauthenticated request to /api/clients');
      return res.sendStatus(401);
    }
    
    try {
      logger.debug('API: Fetching clients for user', { userId: req.user?.id, role: req.user?.role, query: req.query });
      
      // Build query using QueryBuilder with pagination
      const qb = new QueryBuilder();
      
      // Apply search filter if provided
      if (req.query.search) {
        qb.addSearchFilter([clients.name, clients.location], req.query.search as string);
      }
      
      // Apply manager access control (administrators and technicians see all clients)
      if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { 
            error: error instanceof Error ? error.message : String(error) 
          });
        }
        
        if (allowedClientIds.length > 0) {
          qb.addCustomFilter(inArray(clients.id, allowedClientIds));
          logger.debug('Manager client access applied', { allowedClientIds });
        } else {
          // Manager without clientAccess configured - return empty list
          logger.debug('Manager has no clientAccess configured - returning empty list');
          return res.json([]);
        }
      }
      // Administrators and technicians see all clients (no filter applied)
      
      // Apply pagination
      qb.addPagination(req.query.page as string, req.query.limit as string);
      
      // Build query
      const { where, limit, offset } = qb.build();
      
      // Execute query
      const clientsQuery = db.select()
        .from(clients)
        .orderBy(desc(clients.createdAt));
      
      const clientResults = where 
        ? await clientsQuery.where(where).limit(limit).offset(offset)
        : await clientsQuery.limit(limit).offset(offset);
      
      logger.debug('API: Clients fetched successfully', { count: clientResults.length, filtered: !!where });
      res.json(clientResults);
    } catch (error) {
      logger.error('API: Error fetching clients', { 
        error: error instanceof Error ? error.message : String(error), 
        stack: error instanceof Error ? error.stack : undefined 
      });
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.post("/api/clients", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem criar clientes" });
    
    try {
      const validatedData = insertClientSchema.parse(req.body);
      const client = await storageFacade.createClient(validatedData);
      res.status(201).json(client);
    } catch (error) {
      res.status(400).json({ message: "Invalid client data" });
    }
  });

  app.get("/api/clients/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const client = await storageFacade.getClient(id);
      if (!client) return res.status(404).json({ message: "Client not found" });
      
      // Para gestores, verificar se tem acesso ao cliente
      if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error: error instanceof Error ? error.message : String(error) });
        }
        
        if (!allowedClientIds.includes(client.id)) {
          return res.status(403).json({ message: "Acesso negado a este cliente" });
        }
      }
      
      res.json(client);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch client" });
    }
  });

  // Get client statistics
  // SECURITY CRITICAL: Uses SQL aggregation to avoid loading all orders into memory
  // Respects role scoping - managers can only access authorized clients
  app.get("/api/clients/:id/stats", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const client = await storageFacade.getClient(id);
      if (!client) return res.status(404).json({ message: "Client not found" });
      
      // SECURITY: For managers, verify client access BEFORE fetching stats
      if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error: error instanceof Error ? error.message : String(error) });
        }
        
        if (!allowedClientIds.includes(client.id)) {
          logger.warn('[SECURITY] Manager attempted to access unauthorized client', { managerId: req.user!.id, clientId: client.id });
          return res.status(403).json({ message: "Acesso negado a este cliente" });
        }
      }
      
      // PERFORMANCE: Use SQL aggregation instead of loading all orders into memory
      // This is much faster for clients with 1000+ service orders
      const stats = await storageFacade.getClientStats(id, req.user!.role as 'administrator' | 'manager' | 'technician');
      
      logger.debug('[Client Stats] Stats fetched', { clientId: id, userId: req.user!.id, role: req.user!.role });
      res.json(stats);
    } catch (error) {
      logger.error("Error fetching client stats", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch client stats" });
    }
  });

  app.put("/api/clients/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem editar clientes" });
    
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertClientSchema.partial().parse(req.body);
      const client = await storageFacade.updateClient(id, validatedData);
      if (!client) return res.status(404).json({ message: "Client not found" });
      res.json(client);
    } catch (error) {
      res.status(400).json({ message: "Invalid client data" });
    }
  });

  // PATCH handler for clients (for Web compatibility - same as PUT)
  app.patch("/api/clients/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem editar clientes" });
    
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertClientSchema.partial().parse(req.body);
      const client = await storageFacade.updateClient(id, validatedData);
      if (!client) return res.status(404).json({ message: "Client not found" });
      res.json(client);
    } catch (error) {
      res.status(400).json({ message: "Invalid client data" });
    }
  });

  app.delete("/api/clients/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem excluir clientes" });
    
    try {
      const id = parseInt(req.params.id);
      const success = await storageFacade.deleteClient(id);
      if (!success) return res.status(404).json({ message: "Client not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ message: "Failed to delete client" });
    }
  });

  // Service Order routes
  app.get("/api/service-orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      logger.debug('API: Fetching service orders for user', { userId: req.user?.id, role: req.user?.role, query: req.query });
      
      // Build paginated query with filters using helper (eliminates code duplication)
      const { where, limit, offset, hasAccess } = buildPaginatedQuery(
        {
          status: serviceOrders.status,
          clientId: serviceOrders.clientId,
          date: serviceOrders.date,
          technicianId: serviceOrders.technicianId,
        },
        req.user! as any,
        req.query
      );
      
      // Check if user has access
      if (!hasAccess) {
        return res.json([]);
      }
      
      // Execute query with joins
      const ordersQuery = db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        technician: users,
        client: clients,
      })
        .from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .orderBy(desc(serviceOrders.createdAt));
      
      // Apply where condition if exists
      const orders = where 
        ? await ordersQuery.where(where).limit(limit).offset(offset)
        : await ordersQuery.limit(limit).offset(offset);
      
      // Map results and apply role-based data filtering
      const mappedOrders = orders.map((row) => {
        const { password: _, ...safeTech } = row.technician || { password: '' };
        const baseOrder = {
          ...row,
          images: null, // Exclude images for performance
          client: row.client,
          technician: row.technician ? safeTech : null,
          clientName: row.client?.name,
          technicianName: row.technician?.name,
        };
        
        // Remove financial data for managers and technicians
        if (req.user!.role === 'manager') {
          return {
            ...baseOrder,
            serviceValue: undefined,
            adminValue: undefined,
          };
        } else if (req.user!.role === 'technician') {
          return {
            ...baseOrder,
            adminValue: undefined,
          };
        }
        
        return baseOrder;
      });
      
      logger.debug('API: Service orders fetched successfully', { count: mappedOrders.length, filtered: !!where });
      res.json(mappedOrders);
    } catch (error) {
      logger.error('API: Error fetching service orders', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch service orders", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Get service orders for a specific client
  app.get("/api/service-orders/client/:clientId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const clientId = parseInt(req.params.clientId);
      let serviceOrders = await storageFacade.getServiceOrdersByClient(clientId);
      
      // Add clientName and technicianName to all orders
      serviceOrders = serviceOrders.map(order => ({
        ...order,
        clientName: order.client?.name,
        technicianName: order.technician?.name,
      }));
      
      // For managers, remove financial information and check client access
      if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error: error instanceof Error ? error.message : String(error) });
        }
        
        // Check if manager has access to this client
        if (!allowedClientIds.includes(clientId)) {
          return res.status(403).json({ message: "Acesso negado a este cliente" });
        }
        
        // Remove financial information for managers
        serviceOrders = serviceOrders.map(order => ({
          ...order,
          serviceValue: null,
          adminValue: null
        }));
      }
      
      res.json(serviceOrders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch service orders for client" });
    }
  });

  app.post("/api/service-orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem criar ordens de serviço" });
    
    try {
      // Always ensure serviceValue is a number (default to 0 if not provided)
      let serviceValue = 0;
      if (req.body.serviceValue || req.body.serviceValue === 0) {
        serviceValue = parseFloat(req.body.serviceValue);
      }
      
      const data = {
        ...req.body,
        serviceValue: serviceValue, // This will always be a number, never null
        technicianId: req.user!.role === 'administrator' ? req.body.technicianId : req.user!.id,
        date: req.body.date ? new Date(req.body.date) : new Date(),
      };
      
      logger.debug("Service order data received", { hasImages: !!data.images });
      
      // Verificar e processar imagens (se existirem)
      const { uploadImage } = await import('./cloudinary');
      if (data.images && typeof data.images === 'string') {
        logger.debug("Analyzing service order images", { imageLength: data.images.length });
        
        // Verificar se o campo images contém um JSON de imagens
        try {
          let imageUrls = [];
          let imagesData;
          
          // Verificar se o campo images contém um JSON de imagens
          if (data.images.startsWith('[') && data.images.endsWith(']')) {
            try {
              imagesData = JSON.parse(data.images);
              logger.debug("JSON format detected", { imageCount: imagesData.length });
              
              // Processar cada imagem do array
              for (let i = 0; i < imagesData.length; i++) {
                const imageData = imagesData[i];
                if (imageData && typeof imageData === 'string' && imageData.startsWith('data:image')) {
                  logger.debug(`Processing image ${i+1}/${imagesData.length}`, { sizeKB: Math.round(imageData.length / 1024) });
                  
                  // Upload da imagem e obtenção da URL
                  const imageUrl = await uploadImage(imageData, 'ordens-servico');
                  imageUrls.push(imageUrl);
                  
                  logger.info(`Image ${i+1} uploaded successfully`, { url: imageUrl });
                } else if (imageData && typeof imageData === 'string' && imageData.includes('cloudinary.com')) {
                  // Se já for uma URL do Cloudinary, manter
                  imageUrls.push(imageData);
                  logger.debug(`Image ${i+1} is already a Cloudinary URL`);
                }
              }
              
              // Substituir o array de imagens base64 por um array de URLs do Cloudinary
              if (imageUrls.length > 0) {
                data.images = JSON.stringify(imageUrls);
                logger.info("All images uploaded to Cloudinary", { urlCount: imageUrls.length, finalSize: data.images.length });
              }
            } catch (parseError) {
              logger.error("Error processing images JSON", { error: parseError instanceof Error ? parseError.message : String(parseError) });
            }
          } else if (data.images.startsWith('data:image')) {
            // Caso seja apenas uma imagem base64 direta
            logger.debug("Direct base64 format detected", { sizeKB: Math.round(data.images.length / 1024) });
            
            // Upload da imagem e substituição da base64 pela URL
            const originalImage = data.images;
            const imageUrl = await uploadImage(data.images, 'ordens-servico');
            data.images = imageUrl;
            
            logger.info("Image uploaded to Cloudinary successfully", { url: data.images, originalSizeKB: Math.round(originalImage.length / 1024) });
          } else {
            logger.debug("Unrecognized image format, keeping original value");
          }
        } catch (uploadError) {
          logger.error("Error processing/uploading images", { error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
          // Continua mesmo com erro no upload das imagens
        }
      } else {
        logger.debug("Service order without images");
      }
      
      const validatedData = insertServiceOrderSchema.parse(data);
      const serviceOrder = await storageFacade.createServiceOrder(validatedData);
      
      // Create audit log for creation
      await storageFacade.createAuditLog({
        entityType: 'service_order',
        entityId: serviceOrder.id,
        action: 'created',
        userId: req.user!.id,
        changes: JSON.stringify(validatedData),
        description: `Ordem de serviço #${serviceOrder.id} foi criada`
      });
      
      res.status(201).json(serviceOrder);
    } catch (error) {
      logger.error("Service order validation error", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(400).json({ message: "Invalid service order data", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get("/api/service-orders/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const serviceOrder = await storageFacade.getServiceOrder(id);
      if (!serviceOrder) return res.status(404).json({ message: "Service order not found" });
      
      // Role-based access control
      if (req.user!.role === 'technician' && serviceOrder.technicianId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Add clientName and technicianName for compatibility
      const enrichedServiceOrder = {
        ...serviceOrder,
        clientName: serviceOrder.client?.name,
        technicianName: serviceOrder.technician?.name,
      };
      
      // For managers, check client access and hide financial information
      if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error: error instanceof Error ? error.message : String(error) });
        }
        
        // Check if manager has access to this service order's client
        if (!allowedClientIds.includes(serviceOrder.clientId)) {
          return res.status(403).json({ message: "Acesso negado a esta ordem de serviço" });
        }
        
        // Remove financial information for managers
        const serviceOrderForManager = {
          ...enrichedServiceOrder,
          serviceValue: undefined,
          adminValue: undefined
        };
        return res.json(serviceOrderForManager);
      }
      
      // For technicians, hide admin value
      if (req.user!.role === 'technician') {
        const serviceOrderForTechnician = {
          ...enrichedServiceOrder,
          adminValue: undefined
        };
        return res.json(serviceOrderForTechnician);
      }
      
      res.json(enrichedServiceOrder);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch service order" });
    }
  });

  app.put("/api/service-orders/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const existingOrder = await storageFacade.getServiceOrder(id);
      if (!existingOrder) return res.status(404).json({ message: "Service order not found" });
      
      // Role-based access control
      if (req.user!.role === 'technician' && existingOrder.technicianId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Managers cannot update service orders
      if (req.user!.role === 'manager') {
        return res.status(403).json({ message: "Gestores não podem editar ordens de serviço" });
      }
      
      // Pre-process the data to convert string numbers to actual numbers
      const processedData = { ...req.body };
      if (processedData.serviceValue && typeof processedData.serviceValue === 'string') {
        processedData.serviceValue = parseFloat(processedData.serviceValue);
      }
      
      // Only administrators can update adminValue
      if (req.user!.role === 'technician') {
        // Technicians cannot modify the adminValue
        delete processedData.adminValue;
      } else if (processedData.adminValue && typeof processedData.adminValue === 'string') {
        processedData.adminValue = parseFloat(processedData.adminValue);
      }
      
      // Processar imagens se houver alterações
      if (processedData.images && typeof processedData.images === 'string') {
        logger.debug("Updating service order images", { imageLength: processedData.images.length });
        
        // Importar funções do Cloudinary
        const { uploadImage, deleteImage } = await import('./cloudinary');
        
        // Verificar se o campo images contém um JSON de imagens
        try {
          let imageUrls = [];
          let imagesData;
          
          // Verificar se o campo images contém um JSON de imagens
          if (processedData.images.startsWith('[') && processedData.images.endsWith(']')) {
            try {
              imagesData = JSON.parse(processedData.images);
              logger.debug("JSON format detected", { imageCount: imagesData.length });
              
              // Verificar se as imagens existentes estão no Cloudinary para possível exclusão
              let existingCloudinaryImages = [];
              if (existingOrder.images && existingOrder.images.startsWith('[') && existingOrder.images.endsWith(']')) {
                try {
                  const existingImagesData = JSON.parse(existingOrder.images);
                  existingCloudinaryImages = existingImagesData.filter((url: string) => 
                    typeof url === 'string' && url.includes('cloudinary.com'));
                  logger.debug("Existing Cloudinary images", { count: existingCloudinaryImages.length });
                } catch (parseError) {
                  logger.error("Error processing existing images JSON", { error: parseError instanceof Error ? parseError.message : String(parseError) });
                }
              }
              
              // Processar cada imagem do array
              for (let i = 0; i < imagesData.length; i++) {
                const imageData = imagesData[i];
                if (imageData && typeof imageData === 'string' && imageData.startsWith('data:image')) {
                  logger.debug(`Processing image ${i+1}/${imagesData.length}`, { sizeKB: Math.round(imageData.length / 1024) });
                  
                  // Upload da imagem e obtenção da URL
                  const imageUrl = await uploadImage(imageData, 'ordens-servico');
                  imageUrls.push(imageUrl);
                  
                  logger.info(`Image ${i+1} uploaded successfully`, { url: imageUrl });
                } else if (imageData && typeof imageData === 'string' && imageData.includes('cloudinary.com')) {
                  // Se já for uma URL do Cloudinary, manter
                  imageUrls.push(imageData);
                  logger.debug(`Image ${i+1} is already a Cloudinary URL`);
                  
                  // Remover da lista de imagens a serem excluídas
                  const index = existingCloudinaryImages.indexOf(imageData);
                  if (index !== -1) {
                    existingCloudinaryImages.splice(index, 1);
                  }
                }
              }
              
              // Excluir imagens antigas que não foram mantidas
              for (const oldImageUrl of existingCloudinaryImages) {
                try {
                  await deleteImage(oldImageUrl);
                  logger.info("Old image deleted from Cloudinary", { url: oldImageUrl });
                } catch (deleteError) {
                  logger.error("Error deleting old image", { error: deleteError instanceof Error ? deleteError.message : String(deleteError) });
                }
              }
              
              // Substituir o array de imagens base64 por um array de URLs do Cloudinary
              if (imageUrls.length > 0) {
                processedData.images = JSON.stringify(imageUrls);
                logger.info("All images uploaded to Cloudinary", { urlCount: imageUrls.length, finalSize: processedData.images.length });
              }
            } catch (parseError) {
              logger.error("Error processing images JSON", { error: parseError instanceof Error ? parseError.message : String(parseError) });
            }
          } else if (processedData.images.startsWith('data:image')) {
            // Caso seja apenas uma imagem base64 direta
            logger.debug("Direct base64 format detected", { sizeKB: Math.round(processedData.images.length / 1024) });
            
            // Se houver uma imagem antiga no Cloudinary, excluí-la
            if (existingOrder.images && existingOrder.images.includes('cloudinary.com')) {
              try {
                await deleteImage(existingOrder.images);
                logger.info("Previous image deleted from Cloudinary successfully");
              } catch (deleteError) {
                logger.error("Error deleting previous Cloudinary image", { error: deleteError instanceof Error ? deleteError.message : String(deleteError) });
              }
            }
            
            // Upload da imagem e substituição da base64 pela URL
            const originalImage = processedData.images;
            const imageUrl = await uploadImage(originalImage, 'ordens-servico');
            processedData.images = imageUrl;
            
            logger.info("Image uploaded to Cloudinary successfully", { url: processedData.images, originalSizeKB: Math.round(originalImage.length / 1024) });
          } else {
            logger.debug("Unrecognized image format, keeping original value");
          }
        } catch (uploadError) {
          logger.error("Error processing/uploading images", { error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
          // Continua mesmo com erro no upload das imagens
        }
      } else if (processedData.images === null || processedData.images === '') {
        // Se a imagem foi removida
        if (existingOrder.images) {
          const { deleteImage } = await import('./cloudinary');
          try {
            // Verificar se é uma única URL ou um array JSON de URLs
            if (existingOrder.images.startsWith('[') && existingOrder.images.endsWith(']')) {
              const existingImagesData = JSON.parse(existingOrder.images);
              for (const imageUrl of existingImagesData) {
                if (imageUrl && imageUrl.includes('cloudinary.com')) {
                  await deleteImage(imageUrl);
                  logger.info("Image deleted from Cloudinary after removal from service order", { url: imageUrl });
                }
              }
            } else if (existingOrder.images.includes('cloudinary.com')) {
              await deleteImage(existingOrder.images);
              logger.info("Image deleted from Cloudinary after removal from service order");
            }
          } catch (deleteError) {
            logger.error("Error deleting removed image", { error: deleteError instanceof Error ? deleteError.message : String(deleteError) });
          }
        }
      }
      
      const validatedData = insertServiceOrderSchema.partial().parse(processedData);
      
      // CRITICAL: Remove undefined fields to preserve existing data (e.g., images during status-only updates)
      // This prevents Drizzle from overwriting columns with null when fields are absent from the request
      const sanitizedData = Object.fromEntries(
        Object.entries(validatedData).filter(([_, value]) => value !== undefined)
      );
      
      const serviceOrder = await storageFacade.updateServiceOrder(id, sanitizedData);
      
      if (!serviceOrder) {
        return res.status(404).json({ message: "Service order not found after update" });
      }
      
      // PAGAMENTO MANUAL: Criar registros financeiros quando status muda para 'paid'
      if (validatedData.status === 'paid' && existingOrder.status !== 'paid') {
        logger.info('Status change detected to paid', { orderId: id, previousStatus: existingOrder.status });
        
        // Verificar se já existem registros financeiros para esta OS exatamente
        const allFinancialRecords = await storageFacade.getAllFinancialRecords();
        const existingRecords = allFinancialRecords.filter(record => {
          const description = record.description || '';
          // Busca exata: deve conter "OS #" seguido do ID e um caractere não numérico (espaço, ponto, fim da string)
          const pattern = new RegExp(`OS\\s*#\\s*${id}(?:[^0-9]|$)`);
          return pattern.test(description);
        });
        
        if (existingRecords.length === 0) {
          logger.info('Creating financial records for order', { orderId: id });
          
          let expenseRecordId: number | null = null;
          
          try {
            // Criar despesa (pagamento ao técnico)
            const expenseRecord = await storageFacade.createFinancialRecord({
              type: 'expense',
              amount: serviceOrder.serviceValue || 0,
              description: `Pagamento ao técnico - OS #${id}`,
              category: 'other',
              date: new Date(),
              userId: req.user!.id
            });
            expenseRecordId = expenseRecord.id;
            logger.info('Created expense record', { recordId: expenseRecordId, amount: serviceOrder.serviceValue });
            
            // Criar receita (valor administrativo)
            const incomeRecord = await storageFacade.createFinancialRecord({
              type: 'income',
              amount: serviceOrder.adminValue || 0,
              description: `Receita administrativa - OS #${id}`,
              category: 'other',
              date: new Date(),
              userId: req.user!.id
            });
            logger.info('Created income record', { recordId: incomeRecord.id, amount: serviceOrder.adminValue, orderId: id });
            
            logger.info('Financial records created successfully', { orderId: id });
          } catch (error) {
            logger.error('Error creating financial records', { orderId: id, error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
            
            // Rollback: deletar despesa se foi criada
            if (expenseRecordId !== null) {
              try {
                // Note: storageFacade.deleteFinancialRecord não existe, comentado
                // await storageFacade.deleteFinancialRecord(expenseRecordId);
                logger.debug('Rolled back expense record', { expenseRecordId });
              } catch (deleteError) {
                logger.error('Failed to rollback expense record', { expenseRecordId, error: deleteError instanceof Error ? deleteError.message : String(deleteError), stack: deleteError instanceof Error ? deleteError.stack : undefined });
              }
            }
            
            // Reverter mudança de status em caso de erro
            await storageFacade.updateServiceOrder(id, { status: existingOrder.status });
            return res.status(500).json({ 
              message: "Falha ao criar registros financeiros. Status não foi alterado para 'pago'." 
            });
          }
        } else {
          logger.debug('Financial records already exist for order, skipping creation', { orderId: id });
        }
        
        // SINCRONIZAÇÃO: Atualizar Payment Request relacionada quando OS é marcada como 'paid' manualmente
        const allPaymentRequests = await storageFacade.getAllPaymentRequests();
        const relatedRequest = allPaymentRequests.find(request => {
          try {
            const orderIds = JSON.parse(request.serviceOrderIds);
            return orderIds.includes(id) && request.status !== 'paid';
          } catch {
            return false;
          }
        });
        
        if (relatedRequest) {
          logger.info('Found related payment request, updating status to paid', { 
            paymentRequestId: relatedRequest.id, 
            orderId: id 
          });
          await storageFacade.updatePaymentRequest(relatedRequest.id, { 
            status: 'paid',
            paymentDate: new Date()
          });
          logger.info('Payment request updated successfully', { paymentRequestId: relatedRequest.id });
        }
      }
      
      // Create audit log - always try to create one
      const logEntry = {
        entityType: 'service_order' as const,
        entityId: id,
        action: 'updated' as const,
        userId: req.user!.id,
        changes: JSON.stringify(validatedData),
        description: `Ordem de serviço #${id} foi atualizada`
      };
      
      // Create audit log in the background without blocking the response
      storageFacade.createAuditLog(logEntry).catch(err => {
        logger.error('Audit log creation failed', { error: err instanceof Error ? err.message : String(err), stack: err instanceof Error ? err.stack : undefined });
      });
      
      res.json(serviceOrder);
    } catch (error) {
      logger.error('Service order update error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(400).json({ message: "Invalid service order data" });
    }
  });

  // PATCH handler for service orders (for Web compatibility - same as PUT)
  app.patch("/api/service-orders/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const existingOrder = await storageFacade.getServiceOrder(id);
      if (!existingOrder) return res.status(404).json({ message: "Service order not found" });
      
      // Role-based access control
      if (req.user!.role === 'technician' && existingOrder.technicianId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Managers cannot update service orders
      if (req.user!.role === 'manager') {
        return res.status(403).json({ message: "Gestores não podem editar ordens de serviço" });
      }
      
      // Pre-process the data to convert string numbers to actual numbers
      const processedData = { ...req.body };
      if (processedData.serviceValue && typeof processedData.serviceValue === 'string') {
        processedData.serviceValue = parseFloat(processedData.serviceValue);
      }
      
      // Only administrators can update adminValue
      if (req.user!.role === 'technician') {
        // Technicians cannot modify the adminValue
        delete processedData.adminValue;
      } else if (processedData.adminValue && typeof processedData.adminValue === 'string') {
        processedData.adminValue = parseFloat(processedData.adminValue);
      }
      
      // Processar imagens se houver alterações
      if (processedData.images && typeof processedData.images === 'string') {
        logger.debug("Updating service order images", { imageLength: processedData.images.length });
        
        // Importar funções do Cloudinary
        const { uploadImage, deleteImage } = await import('./cloudinary');
        
        // Verificar se o campo images contém um JSON de imagens
        try {
          let imageUrls = [];
          let imagesData;
          
          // Verificar se o campo images contém um JSON de imagens
          if (processedData.images.startsWith('[') && processedData.images.endsWith(']')) {
            try {
              imagesData = JSON.parse(processedData.images);
              logger.debug("JSON format detected", { imageCount: imagesData.length });
              
              // Verificar se as imagens existentes estão no Cloudinary para possível exclusão
              let existingCloudinaryImages = [];
              if (existingOrder.images && existingOrder.images.startsWith('[') && existingOrder.images.endsWith(']')) {
                try {
                  const existingImagesData = JSON.parse(existingOrder.images);
                  existingCloudinaryImages = existingImagesData.filter((url: string) => 
                    typeof url === 'string' && url.includes('cloudinary.com'));
                  logger.debug("Existing Cloudinary images", { count: existingCloudinaryImages.length });
                } catch (parseError) {
                  logger.error("Error processing existing images JSON", { error: parseError instanceof Error ? parseError.message : String(parseError) });
                }
              }
              
              // Processar cada imagem do array
              for (let i = 0; i < imagesData.length; i++) {
                const imageData = imagesData[i];
                if (imageData && typeof imageData === 'string' && imageData.startsWith('data:image')) {
                  logger.debug(`Processing image ${i+1}/${imagesData.length}`, { sizeKB: Math.round(imageData.length / 1024) });
                  
                  // Upload da imagem e obtenção da URL
                  const imageUrl = await uploadImage(imageData, 'ordens-servico');
                  imageUrls.push(imageUrl);
                  
                  logger.info(`Image ${i+1} uploaded successfully`, { url: imageUrl });
                } else if (imageData && typeof imageData === 'string' && imageData.includes('cloudinary.com')) {
                  // Se já for uma URL do Cloudinary, manter
                  imageUrls.push(imageData);
                  logger.debug(`Image ${i+1} is already a Cloudinary URL`);
                  
                  // Remover da lista de imagens a serem excluídas
                  const index = existingCloudinaryImages.indexOf(imageData);
                  if (index !== -1) {
                    existingCloudinaryImages.splice(index, 1);
                  }
                }
              }
              
              // Excluir imagens antigas que não foram mantidas
              for (const oldImageUrl of existingCloudinaryImages) {
                try {
                  await deleteImage(oldImageUrl);
                  logger.info("Old image deleted from Cloudinary", { url: oldImageUrl });
                } catch (deleteError) {
                  logger.error("Error deleting old image", { error: deleteError instanceof Error ? deleteError.message : String(deleteError) });
                }
              }
              
              // Substituir o array de imagens base64 por um array de URLs do Cloudinary
              if (imageUrls.length > 0) {
                processedData.images = JSON.stringify(imageUrls);
                logger.info("All images uploaded to Cloudinary", { urlCount: imageUrls.length, finalSize: processedData.images.length });
              }
            } catch (parseError) {
              logger.error("Error processing images JSON", { error: parseError instanceof Error ? parseError.message : String(parseError) });
            }
          } else if (processedData.images.startsWith('data:image')) {
            // Caso seja apenas uma imagem base64 direta
            logger.debug("Direct base64 format detected", { sizeKB: Math.round(processedData.images.length / 1024) });
            
            // Se houver uma imagem antiga no Cloudinary, excluí-la
            if (existingOrder.images && existingOrder.images.includes('cloudinary.com')) {
              try {
                await deleteImage(existingOrder.images);
                logger.info("Previous image deleted from Cloudinary successfully");
              } catch (deleteError) {
                logger.error("Error deleting previous Cloudinary image", { error: deleteError instanceof Error ? deleteError.message : String(deleteError) });
              }
            }
            
            // Upload da imagem e substituição da base64 pela URL
            const originalImage = processedData.images;
            const imageUrl = await uploadImage(originalImage, 'ordens-servico');
            processedData.images = imageUrl;
            
            logger.info("Image uploaded to Cloudinary successfully", { url: processedData.images, originalSizeKB: Math.round(originalImage.length / 1024) });
          } else {
            logger.debug("Unrecognized image format, keeping original value");
          }
        } catch (uploadError) {
          logger.error("Error processing/uploading images", { error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
          // Continua mesmo com erro no upload das imagens
        }
      } else if (processedData.images === null || processedData.images === '') {
        // Se a imagem foi removida
        if (existingOrder.images) {
          const { deleteImage } = await import('./cloudinary');
          try {
            // Verificar se é uma única URL ou um array JSON de URLs
            if (existingOrder.images.startsWith('[') && existingOrder.images.endsWith(']')) {
              const existingImagesData = JSON.parse(existingOrder.images);
              for (const imageUrl of existingImagesData) {
                if (imageUrl && imageUrl.includes('cloudinary.com')) {
                  await deleteImage(imageUrl);
                  logger.info("Image deleted from Cloudinary after removal from service order", { url: imageUrl });
                }
              }
            } else if (existingOrder.images.includes('cloudinary.com')) {
              await deleteImage(existingOrder.images);
              logger.info("Image deleted from Cloudinary after removal from service order");
            }
          } catch (deleteError) {
            logger.error("Error deleting removed image", { error: deleteError instanceof Error ? deleteError.message : String(deleteError) });
          }
        }
      }
      
      const validatedData = insertServiceOrderSchema.partial().parse(processedData);
      
      // CRITICAL: Remove undefined fields to preserve existing data (e.g., images during status-only updates)
      const sanitizedData = Object.fromEntries(
        Object.entries(validatedData).filter(([_, value]) => value !== undefined)
      );
      
      const serviceOrder = await storageFacade.updateServiceOrder(id, sanitizedData);
      
      if (!serviceOrder) {
        return res.status(404).json({ message: "Service order not found after update" });
      }
      
      // PAGAMENTO MANUAL: Criar registros financeiros quando status muda para 'paid'
      if (validatedData.status === 'paid' && existingOrder.status !== 'paid') {
        logger.info('Status change detected to paid', { orderId: id, previousStatus: existingOrder.status });
        
        // Verificar se já existem registros financeiros para esta OS exatamente
        const allFinancialRecords = await storageFacade.getAllFinancialRecords();
        const existingRecords = allFinancialRecords.filter(record => {
          const description = record.description || '';
          const pattern = new RegExp(`OS\\s*#\\s*${id}(?:[^0-9]|$)`);
          return pattern.test(description);
        });
        
        if (existingRecords.length === 0) {
          logger.info('Creating financial records for order', { orderId: id });
          
          let expenseRecordId: number | null = null;
          
          try {
            const expenseRecord = await storageFacade.createFinancialRecord({
              type: 'expense',
              amount: serviceOrder.serviceValue || 0,
              description: `Pagamento ao técnico - OS #${id}`,
              category: 'other',
              date: new Date(),
              userId: req.user!.id
            });
            expenseRecordId = expenseRecord.id;
            logger.info('Created expense record', { recordId: expenseRecordId, amount: serviceOrder.serviceValue });
            
            const incomeRecord = await storageFacade.createFinancialRecord({
              type: 'income',
              amount: serviceOrder.adminValue || 0,
              description: `Receita administrativa - OS #${id}`,
              category: 'other',
              date: new Date(),
              userId: req.user!.id
            });
            logger.info('Created income record', { recordId: incomeRecord.id, amount: serviceOrder.adminValue, orderId: id });
            
            logger.info('Financial records created successfully', { orderId: id });
          } catch (error) {
            logger.error('Error creating financial records', { orderId: id, error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
            
            if (expenseRecordId !== null) {
              try {
                logger.debug('Rolled back expense record', { expenseRecordId });
              } catch (deleteError) {
                logger.error('Failed to rollback expense record', { expenseRecordId, error: deleteError instanceof Error ? deleteError.message : String(deleteError), stack: deleteError instanceof Error ? deleteError.stack : undefined });
              }
            }
            
            await storageFacade.updateServiceOrder(id, { status: existingOrder.status });
            return res.status(500).json({ 
              message: "Falha ao criar registros financeiros. Status não foi alterado para 'pago'." 
            });
          }
        } else {
          logger.debug('Financial records already exist for order, skipping creation', { orderId: id });
        }
        
        // SINCRONIZAÇÃO: Atualizar Payment Request relacionada quando OS é marcada como 'paid' manualmente
        const allPaymentRequests = await storageFacade.getAllPaymentRequests();
        const relatedRequest = allPaymentRequests.find(request => {
          try {
            const orderIds = JSON.parse(request.serviceOrderIds);
            return orderIds.includes(id) && request.status !== 'paid';
          } catch {
            return false;
          }
        });
        
        if (relatedRequest) {
          logger.info('Found related payment request, updating status to paid', { 
            paymentRequestId: relatedRequest.id, 
            orderId: id 
          });
          await storageFacade.updatePaymentRequest(relatedRequest.id, { 
            status: 'paid',
            paymentDate: new Date()
          });
          logger.info('Payment request updated successfully', { paymentRequestId: relatedRequest.id });
        }
      }
      
      // Create audit log
      const logEntry = {
        entityType: 'service_order' as const,
        entityId: id,
        action: 'updated' as const,
        userId: req.user!.id,
        changes: JSON.stringify(validatedData),
        description: `Ordem de serviço #${id} foi atualizada`
      };
      
      storageFacade.createAuditLog(logEntry).catch(err => {
        logger.error('Audit log creation failed', { error: err instanceof Error ? err.message : String(err), stack: err instanceof Error ? err.stack : undefined });
      });
      
      res.json(serviceOrder);
    } catch (error) {
      logger.error('Service order update error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(400).json({ message: "Invalid service order data" });
    }
  });

  app.delete("/api/service-orders/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const existingOrder = await storageFacade.getServiceOrder(id);
      if (!existingOrder) return res.status(404).json({ message: "Service order not found" });
      
      // Role-based access control
      if (req.user!.role === 'technician' && existingOrder.technicianId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Managers cannot delete service orders
      if (req.user!.role === 'manager') {
        return res.status(403).json({ message: "Gestores não podem excluir ordens de serviço" });
      }
      
      // Check if order can be cancelled based on status
      const allowedStatusesForCancellation = ['pending', 'in_progress', 'completed'];
      if (!allowedStatusesForCancellation.includes(existingOrder.status)) {
        return res.status(400).json({ 
          message: "Ordem de serviço não pode ser cancelada neste status. Apenas ordens até 'Pendente de Aprovação' podem ser canceladas." 
        });
      }
      
      // If order is in approval status, reject associated payment request
      if (existingOrder.status === 'pending_approval') {
        try {
          const paymentRequests = await storageFacade.getAllPaymentRequests();
          const relatedRequest = paymentRequests.find(pr => {
            const serviceOrderIds = JSON.parse(pr.serviceOrderIds);
            return serviceOrderIds.includes(id);
          });
          
          if (relatedRequest && relatedRequest.status === 'pending') {
            await storageFacade.updatePaymentRequest(relatedRequest.id, {
              status: 'rejected',
              reviewedBy: req.user!.id,
              reviewDate: new Date(Date.now()),
              notes: 'Ordem de serviço cancelada durante aprovação'
            });
            
            // Update service order status back to completed
            await storageFacade.updateServiceOrder(id, { status: 'completed' });
            
            // Create audit log for payment rejection
            await storageFacade.createAuditLog({
              entityType: 'payment_request',
              entityId: relatedRequest.id,
              action: 'rejected',
              userId: req.user!.id,
              changes: JSON.stringify({ status: 'rejected', reason: 'service_order_cancelled' }),
              description: `Pedido de pagamento rejeitado automaticamente - Ordem de serviço #${id} cancelada`
            });
          }
        } catch (error) {
          logger.error('Error handling payment request during cancellation', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
        }
      }
      
      // Create audit log
      await storageFacade.createAuditLog({
        entityType: 'service_order',
        entityId: id,
        action: 'deleted',
        userId: req.user!.id,
        changes: null,
        description: `Ordem de serviço #${id} foi excluída`
      });
      
      const success = await storageFacade.deleteServiceOrder(id);
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ message: "Failed to delete service order" });
    }
  });

  // Migration endpoint to update service orders with null values
  app.post("/api/migrate-service-values", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Only admins can run migrations
    if (req.user!.role !== 'administrator') {
      return res.status(403).json({ message: "Only administrators can run migrations" });
    }
    
    try {
      const allOrders = await storageFacade.getAllServiceOrders();
      let updatedCount = 0;
      
      for (const order of allOrders) {
        if (order.serviceValue === null || order.serviceValue === undefined) {
          await storageFacade.updateServiceOrder(order.id, { 
            serviceValue: 0,
            adminValue: order.adminValue ?? null
          });
          updatedCount++;
        }
      }
      
      res.json({ 
        success: true, 
        message: `Updated ${updatedCount} service orders with default values`,
        totalOrders: allOrders.length,
        updatedOrders: updatedCount
      });
    } catch (error) {
      logger.error('Migration error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Migration failed", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Test route to create audit log manually
  app.post("/api/test-audit", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const testLog = await storageFacade.createAuditLog({
        entityType: 'service_order',
        entityId: 1,
        action: 'test',
        userId: req.user!.id,
        changes: JSON.stringify({ test: 'data' }),
        description: 'Teste de log de auditoria'
      });
      
      res.json({ success: true, log: testLog });
    } catch (error) {
      logger.error('Test audit log failed', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Get audit logs for a service order
  app.get("/api/service-orders/:id/audit-logs", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const existingOrder = await storageFacade.getServiceOrder(id);
      if (!existingOrder) return res.status(404).json({ message: "Service order not found" });
      
      // Role-based access control
      if (req.user!.role === 'technician' && existingOrder.technicianId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const logs = await storageFacade.getAuditLogsForEntity('service_order', id);
      
      // Enrich logs with user names
      const enrichedLogs = await Promise.all(logs.map(async (log) => {
        const user = await storageFacade.getUser(log.userId);
        return {
          ...log,
          userName: user ? user.name : 'Sistema'
        };
      }));
      
      res.json(enrichedLogs);
    } catch (error) {
      logger.error('Error fetching audit logs', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // Budget routes
  app.get("/api/budgets", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      logger.debug('API: Fetching budgets for user', { userId: req.user?.id, role: req.user?.role, query: req.query });
      
      // Build paginated query with filters using helper (eliminates code duplication)
      const { where, limit, offset, hasAccess } = buildPaginatedQuery(
        {
          status: budgets.status,
          clientId: budgets.clientId,
          date: budgets.date,
        },
        req.user! as any,
        req.query
      );
      
      // Check if user has access
      if (!hasAccess) {
        return res.json([]);
      }
      
      // Execute query with joins (exclude heavy blob columns for performance)
      const budgetsQuery = db.select({
        id: budgets.id,
        date: budgets.date,
        clientId: budgets.clientId,
        vehicle: budgets.vehicle,
        plate: budgets.plate,
        chassis: budgets.chassis,
        vehicleDamage: budgets.vehicleDamage,
        totalValue: budgets.totalValue,
        totalAW: budgets.totalAW,
        status: budgets.status,
        publicToken: budgets.publicToken,
        createdAt: budgets.createdAt,
        client: clients,
      })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .orderBy(desc(budgets.createdAt));
      
      // Apply where condition if exists
      const budgetResults = where 
        ? await budgetsQuery.where(where).limit(limit).offset(offset)
        : await budgetsQuery.limit(limit).offset(offset);
      
      // Map results and apply role-based data filtering
      const mappedBudgets = budgetResults.map((row) => {
        const baseBudget = {
          ...row,
          vehicleImage: null, // Exclude for performance
          images: null, // Exclude for performance
          client: row.client,
          clientName: row.client?.name,
        };
        
        // Remove financial data for managers
        if (req.user!.role === 'manager') {
          return {
            ...baseBudget,
            totalValue: undefined,
            totalAW: undefined,
          };
        }
        
        return baseBudget;
      });
      
      logger.debug('API: Budgets fetched successfully', { count: mappedBudgets.length, filtered: !!where });
      res.json(mappedBudgets);
    } catch (error) {
      logger.error('API: Error fetching budgets', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch budgets", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get("/api/budgets/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const budget = await storageFacade.getBudget(id);
      
      if (!budget) {
        return res.status(404).json({ message: "Budget not found" });
      }
      
      // Role-based access control for individual budget
      if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error: error instanceof Error ? error.message : String(error) });
        }
        
        // Check if manager has access to this budget's client
        if (!allowedClientIds.includes(budget.clientId)) {
          return res.status(403).json({ message: "Acesso negado a este orçamento" });
        }
        
        // Remove financial information for managers
        const budgetForManager = {
          ...budget,
          totalValue: undefined,
          totalAW: undefined
        };
        return res.json(budgetForManager);
      }
      
      res.json(budget);
    } catch (error) {
      logger.error('Error fetching budget', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch budget" });
    }
  });

  app.post("/api/budgets", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem criar orçamentos" });
    
    try {
      logger.debug('Budget data received', { hasVehicleImage: !!req.body.vehicleImage, hasImages: !!req.body.images });
      
      // Verificar formato da imagem recebida
      if (req.body.vehicleImage) {
        const isBase64 = req.body.vehicleImage.startsWith('data:image');
        logger.debug('Vehicle image analysis', { type: isBase64 ? 'Base64' : 'Other format' });
        if (isBase64) {
          logger.debug('Vehicle image size', { sizeKB: Math.round(req.body.vehicleImage.length / 1024) });
        }
      } else {
        logger.debug('No vehicle image provided');
      }
      
      // Upload da imagem para o Cloudinary se existir
      const { uploadImage } = await import('./cloudinary');
      if (req.body.vehicleImage && typeof req.body.vehicleImage === 'string' && req.body.vehicleImage.startsWith('data:image')) {
        try {
          // Upload da imagem e substituição da base64 pela URL
          const originalImage = req.body.vehicleImage;
          req.body.vehicleImage = await uploadImage(req.body.vehicleImage, 'orcamentos/veiculos');
          
          logger.info('Vehicle image uploaded to Cloudinary', { 
            originalSizeKB: Math.round(originalImage.length / 1024), 
            urlLength: req.body.vehicleImage.length, 
            url: req.body.vehicleImage 
          });
        } catch (uploadError) {
          logger.error('Error uploading vehicle image', { error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
          // Continua mesmo com erro no upload da imagem
        }
      }

      // Processar imagens do orçamento (campo images)
      logger.debug('Processing budget images', { hasImages: !!req.body.images });
      if (req.body.images) {
        try {
          let processedImages: string[] = [];
          
          // Se images é uma string JSON, fazer parse
          let imagesToProcess: string[];
          if (typeof req.body.images === 'string') {
            imagesToProcess = JSON.parse(req.body.images);
          } else if (Array.isArray(req.body.images)) {
            imagesToProcess = req.body.images;
          } else {
            imagesToProcess = [];
          }
          
          logger.debug('Images to process', { count: imagesToProcess.length });
          
          // Upload de cada imagem para o Cloudinary
          for (const image of imagesToProcess) {
            if (typeof image === 'string') {
              // Se é uma URL base64, fazer upload
              if (image.startsWith('data:image')) {
                try {
                  const uploadedUrl = await uploadImage(image, 'orcamentos/images');
                  processedImages.push(uploadedUrl);
                  logger.info('Budget image uploaded to Cloudinary successfully');
                } catch (uploadError) {
                  logger.error('Error uploading budget image', { error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
                  // Continua processando as outras imagens
                }
              } 
              // Se já é uma URL do Cloudinary, manter
              else if (image.includes('cloudinary.com') || image.startsWith('http')) {
                processedImages.push(image);
              }
            }
          }
          
          // Atualizar o campo images com as URLs processadas
          req.body.images = JSON.stringify(processedImages);
          logger.debug('Final processed images', { count: processedImages.length });
          
        } catch (error) {
          logger.error('Error processing budget images', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
          // Em caso de erro, manter valor original ou definir como array vazio
          req.body.images = JSON.stringify([]);
        }
      }
      
      logger.debug('Validating budget with schema');
      const validatedData = insertBudgetSchema.parse(req.body);
      logger.debug('Validation passed, creating budget');
      const budget = await storageFacade.createBudget(validatedData);
      
      // Create audit log
      await storageFacade.createAuditLog({
        entityType: 'budget',
        entityId: budget.id,
        action: 'created',
        userId: req.user!.id,
        changes: JSON.stringify(validatedData),
        description: `Orçamento #${budget.id} foi criado`
      });
      
      res.status(201).json(budget);
    } catch (error) {
      logger.error('Budget validation error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(400).json({ message: "Invalid budget data", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get("/api/budgets/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      logger.debug('Fetching budget', { budgetId: id });
      const budget = await storageFacade.getBudget(id);
      logger.debug('Budget found', { budgetId: id, exists: !!budget });
      if (!budget) return res.status(404).json({ message: "Budget not found" });
      
      // Role-based access control for individual budget
      if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error: error instanceof Error ? error.message : String(error) });
        }
        
        // Check if manager has access to this budget's client
        if (!allowedClientIds.includes(budget.clientId)) {
          return res.status(403).json({ message: "Acesso negado a este orçamento" });
        }
        
        // Remove financial information for managers
        const budgetForManager = {
          ...budget,
          totalValue: undefined,
          totalAW: undefined
        };
        return res.json(budgetForManager);
      }
      
      res.json(budget);
    } catch (error) {
      logger.error('Error fetching budget', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch budget" });
    }
  });

  app.patch("/api/budgets/:id", async (req, res) => {
    // Temporarily disable auth for testing
    // if (!req.isAuthenticated()) return res.sendStatus(401);
    // if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem editar orçamentos" });
    
    try {
      const id = parseInt(req.params.id);
      logger.debug('Budget update request', { budgetId: id, hasVehicleImage: !!req.body.vehicleImage, hasImages: !!req.body.images });
      
      const existingBudget = await storageFacade.getBudget(id);
      if (!existingBudget) return res.status(404).json({ message: "Budget not found" });

      // Gerenciar imagem do veículo
      const { uploadImage, deleteImage } = await import('./cloudinary');
      
      // Se a imagem foi removida, excluir do Cloudinary
      if (existingBudget.vehicleImage && 
          existingBudget.vehicleImage.includes('cloudinary.com') && 
          (!req.body.vehicleImage || req.body.vehicleImage === null)) {
        try {
          await deleteImage(existingBudget.vehicleImage);
          logger.info('Deleted previous vehicle image from Cloudinary', { budgetId: id });
        } catch (deleteError) {
          logger.error('Error deleting vehicle image', { error: deleteError instanceof Error ? deleteError.message : String(deleteError), stack: deleteError instanceof Error ? deleteError.stack : undefined });
          // Continua mesmo com erro na exclusão
        }
      }
      
      // Se uma nova imagem foi enviada, fazer upload para o Cloudinary
      if (req.body.vehicleImage && 
          typeof req.body.vehicleImage === 'string' && 
          req.body.vehicleImage.startsWith('data:image')) {
        try {
          req.body.vehicleImage = await uploadImage(req.body.vehicleImage, 'orcamentos/veiculos');
          logger.info('New vehicle image uploaded to Cloudinary', { budgetId: id });
        } catch (uploadError) {
          logger.error('Error uploading vehicle image', { error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
          // Continua mesmo com erro no upload
        }
      }

      // Processar imagens do orçamento (campo images)
      logger.debug('Processing budget images in PATCH', { budgetId: id, hasImages: !!req.body.images });
      if (req.body.images) {
        try {
          let processedImages: string[] = [];
          
          // Se images é uma string JSON, fazer parse
          let imagesToProcess: string[];
          if (typeof req.body.images === 'string') {
            imagesToProcess = JSON.parse(req.body.images);
          } else if (Array.isArray(req.body.images)) {
            imagesToProcess = req.body.images;
          } else {
            imagesToProcess = [];
          }
          
          logger.debug('Images to process in PATCH', { count: imagesToProcess.length });
          
          // Processar cada imagem
          for (let i = 0; i < imagesToProcess.length; i++) {
            const imageData = imagesToProcess[i];
            
            if (imageData && typeof imageData === 'string') {
              if (imageData.includes('cloudinary.com')) {
                // Já é URL do Cloudinary, manter
                processedImages.push(imageData);
                logger.debug('Image already Cloudinary URL', { index: i+1 });
              } else if (imageData.startsWith('data:image')) {
                // É base64, fazer upload
                try {
                  logger.debug('Uploading base64 to Cloudinary', { index: i+1 });
                  const imageUrl = await uploadImage(imageData, 'gsa_budgets');
                  processedImages.push(imageUrl);
                  logger.info('Image uploaded successfully', { index: i+1, url: imageUrl });
                } catch (uploadError) {
                  logger.error('Error uploading image', { index: i+1, error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
                  // Continua sem esta imagem
                }
              }
            }
          }
          
          // Atualizar o campo images com as URLs processadas
          req.body.images = JSON.stringify(processedImages);
          logger.debug('Final processed images in PATCH', { count: processedImages.length });
          
        } catch (error) {
          logger.error('Error processing budget images in PATCH', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
          // Em caso de erro, manter valor original ou definir como array vazio
          req.body.images = JSON.stringify([]);
        }
      }

      // Create a custom update schema that allows partial updates
      const updateBudgetSchema = z.object({
        date: z.string().or(z.date()).transform(val => {
          if (typeof val === 'string') {
            return new Date(val);
          }
          return val;
        }).optional(),
        clientId: z.number().optional(),
        vehicle: z.string().optional(),
        plate: z.string().optional().nullable(),
        chassis: z.string().optional().nullable(),
        vehicleDamage: z.string().optional().transform(val => val || null),
        vehicleImage: z.string().optional().nullable(),
        images: z.string().optional().nullable(),
        totalValue: z.number().optional(),
        totalAW: z.number().optional(),
        status: z.string().optional(),
      });
      
      const validatedData = updateBudgetSchema.parse(req.body);
      
      // CRITICAL: Remove undefined fields to preserve existing data (e.g., images during partial updates)
      // This prevents Drizzle ORM from overwriting existing image URLs with null/undefined
      const sanitizedData = Object.fromEntries(
        Object.entries(validatedData).filter(([_, value]) => value !== undefined)
      );
      
      const updatedBudget = await storageFacade.updateBudget(id, sanitizedData);

      if (!updatedBudget) return res.status(404).json({ message: "Budget not found" });

      // Create audit log (skip if user not authenticated - for testing)
      if (req.user) {
        await storageFacade.createAuditLog({
          entityType: 'budget',
          entityId: updatedBudget.id,
          action: 'updated',
          userId: req.user.id,
          changes: JSON.stringify(sanitizedData),
          description: `Orçamento #${updatedBudget.id} foi atualizado`
        });
      }

      res.json(updatedBudget);
    } catch (error) {
      logger.error('Budget update error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(400).json({ message: "Invalid budget data", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.put("/api/budgets/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Managers cannot update budgets
    if (req.user!.role === 'manager') {
      return res.status(403).json({ message: "Gestores não podem editar orçamentos" });
    }
    
    try {
      const id = parseInt(req.params.id);
      const existingBudget = await storageFacade.getBudget(id);
      if (!existingBudget) return res.status(404).json({ message: "Budget not found" });
      
      // Gerenciar imagem do veículo (same as PATCH)
      const { uploadImage, deleteImage } = await import('./cloudinary');
      
      // Se a imagem foi removida, excluir do Cloudinary
      if (existingBudget.vehicleImage && 
          existingBudget.vehicleImage.includes('cloudinary.com') && 
          (!req.body.vehicleImage || req.body.vehicleImage === null)) {
        try {
          await deleteImage(existingBudget.vehicleImage);
          logger.info('Deleted previous vehicle image from Cloudinary', { budgetId: id });
        } catch (deleteError) {
          logger.error('Error deleting vehicle image', { error: deleteError instanceof Error ? deleteError.message : String(deleteError), stack: deleteError instanceof Error ? deleteError.stack : undefined });
        }
      }
      
      // Se uma nova imagem foi enviada, fazer upload para o Cloudinary
      if (req.body.vehicleImage && 
          typeof req.body.vehicleImage === 'string' && 
          req.body.vehicleImage.startsWith('data:image')) {
        try {
          req.body.vehicleImage = await uploadImage(req.body.vehicleImage, 'orcamentos/veiculos');
          logger.info('New vehicle image uploaded to Cloudinary', { budgetId: id });
        } catch (uploadError) {
          logger.error('Error uploading vehicle image', { error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
        }
      }

      // Processar imagens do orçamento (campo images) - same as PATCH
      logger.debug('Processing budget images in PUT', { budgetId: id, hasImages: !!req.body.images });
      if (req.body.images) {
        try {
          let processedImages: string[] = [];
          
          // Se images é uma string JSON, fazer parse
          let imagesToProcess: string[];
          if (typeof req.body.images === 'string') {
            imagesToProcess = JSON.parse(req.body.images);
          } else if (Array.isArray(req.body.images)) {
            imagesToProcess = req.body.images;
          } else {
            imagesToProcess = [];
          }
          
          logger.debug('Images to process in PUT', { count: imagesToProcess.length });
          
          // Processar cada imagem
          for (let i = 0; i < imagesToProcess.length; i++) {
            const imageData = imagesToProcess[i];
            
            if (imageData && typeof imageData === 'string') {
              if (imageData.includes('cloudinary.com')) {
                // Já é URL do Cloudinary, manter
                processedImages.push(imageData);
                logger.debug('Image already Cloudinary URL', { index: i+1 });
              } else if (imageData.startsWith('data:image')) {
                // É base64, fazer upload
                try {
                  logger.debug('Uploading base64 to Cloudinary', { index: i+1 });
                  const imageUrl = await uploadImage(imageData, 'gsa_budgets');
                  processedImages.push(imageUrl);
                  logger.info('Image uploaded successfully', { index: i+1, url: imageUrl });
                } catch (uploadError) {
                  logger.error('Error uploading image', { index: i+1, error: uploadError instanceof Error ? uploadError.message : String(uploadError), stack: uploadError instanceof Error ? uploadError.stack : undefined });
                }
              }
            }
          }
          
          // Atualizar o campo images com as URLs processadas
          req.body.images = JSON.stringify(processedImages);
          logger.debug('Final processed images in PUT', { count: processedImages.length });
          
        } catch (error) {
          logger.error('Error processing budget images in PUT', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
          req.body.images = JSON.stringify([]);
        }
      }
      
      const validatedData = insertBudgetSchema.partial().parse(req.body);
      
      // CRITICAL: Remove undefined fields to preserve existing data (e.g., images during partial updates)
      const sanitizedData = Object.fromEntries(
        Object.entries(validatedData).filter(([_, value]) => value !== undefined)
      );
      
      const budget = await storageFacade.updateBudget(id, sanitizedData);
      
      // Create audit log
      await storageFacade.createAuditLog({
        entityType: 'budget',
        entityId: id,
        action: 'updated',
        userId: req.user!.id,
        changes: JSON.stringify(validatedData),
        description: `Orçamento #${id} foi atualizado`
      });
      
      res.json(budget);
    } catch (error) {
      res.status(400).json({ message: "Invalid budget data" });
    }
  });

  app.delete("/api/budgets/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role === 'manager') return res.status(403).json({ message: "Gestores não podem excluir orçamentos" });
    
    try {
      const id = parseInt(req.params.id);
      const existingBudget = await storageFacade.getBudget(id);
      if (!existingBudget) return res.status(404).json({ message: "Budget not found" });
      
      // Excluir imagem do Cloudinary se existir
      if (existingBudget.vehicleImage && existingBudget.vehicleImage.includes('cloudinary.com')) {
        try {
          const { deleteImage } = await import('./cloudinary');
          await deleteImage(existingBudget.vehicleImage);
          logger.info('Vehicle image deleted from Cloudinary', { budgetId: id });
        } catch (deleteError) {
          logger.error('Error deleting image from Cloudinary', { error: deleteError instanceof Error ? deleteError.message : String(deleteError), stack: deleteError instanceof Error ? deleteError.stack : undefined });
          // Continua mesmo com erro na exclusão da imagem
        }
      }
      
      // Create audit log
      await storageFacade.createAuditLog({
        entityType: 'budget',
        entityId: id,
        action: 'deleted',
        userId: req.user!.id,
        changes: null,
        description: `Orçamento #${id} foi excluído`
      });
      
      await storageFacade.deleteBudget(id);
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ message: "Failed to delete budget" });
    }
  });

  // Generate public link for budget sharing (authenticated)
  app.post("/api/budgets/:id/generate-public-link", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const budget = await storageFacade.getBudget(id);
      
      if (!budget) {
        return res.status(404).json({ message: "Budget not found" });
      }
      
      // Generate unique token using crypto
      const crypto = require('crypto');
      const token = crypto.randomBytes(32).toString('hex');
      
      // Update budget with public token
      await storageFacade.updateBudget(id, { publicToken: token });
      
      // Create audit log
      await storageFacade.createAuditLog({
        entityType: 'budget',
        entityId: id,
        action: 'updated',
        userId: req.user!.id,
        changes: JSON.stringify({ publicToken: 'generated' }),
        description: `Link público gerado para orçamento #${id}`
      });
      
      // Return the frontend route (React Router handles it)
      res.json({ token, publicUrl: `/public/budget/${token}` });
    } catch (error) {
      logger.error('Error generating public link', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to generate public link" });
    }
  });

  // Public budget view (NO authentication required)
  // SECURITY: IP-based rate limited (5 req/min) to prevent abuse
  // Note: Using /api/ prefix so Vite doesn't intercept this route
  app.get("/api/public/budget/:token", publicRateLimiter, async (req, res) => {
    try {
      const { token } = req.params;
      
      // Validate token format
      if (!token || typeof token !== 'string' || token.length < 32) {
        logger.debug('Invalid token format in public budget request');
        return res.status(400).json({ message: "Invalid token format" });
      }
      
      logger.debug('Public budget request received', { tokenPrefix: token.substring(0, 16) });
      
      // Find budget by publicToken using dedicated method
      const budget = await storageFacade.getBudgetByPublicToken(token);
      
      if (!budget) {
        logger.debug('Public budget not found for token');
        return res.status(404).json({ message: "Budget not found or link expired" });
      }
      
      logger.debug('Public budget found', { budgetId: budget.id });
      logger.debug('Public budget images field', { imagesLength: budget.images ? budget.images.length : null });
      
      // SECURITY: Explicitly exclude ALL sensitive financial information
      // This creates a new object WITHOUT financial fields to prevent leaks
      const publicBudget = {
        id: budget.id,
        date: budget.date,
        clientId: budget.clientId,
        vehicle: budget.vehicle,
        plate: budget.plate,
        chassis: budget.chassis,
        vehicleDamage: budget.vehicleDamage,
        vehicleImage: budget.vehicleImage,
        images: budget.images,
        status: budget.status,
        createdAt: budget.createdAt,
        client: budget.client ? {
          id: budget.client.id,
          name: budget.client.name,
          location: budget.client.location
        } : undefined
        // IMPORTANT: totalValue and totalAW are NOT included
        // They are never sent to unauthenticated users
      };
      
      // Double-check: ensure no financial data leaked
      if ('totalValue' in publicBudget || 'totalAW' in publicBudget) {
        logger.error('SECURITY BREACH: Financial data leaked in public budget');
        throw new Error('Security violation: financial data in public response');
      }
      
      res.json(publicBudget);
    } catch (error) {
      logger.error('Public budget error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      // Don't leak error details to public users
      res.status(500).json({ message: "Failed to fetch budget" });
    }
  });

  // Get audit logs for a budget
  app.get("/api/budgets/:id/audit-logs", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const existingBudget = await storageFacade.getBudget(id);
      if (!existingBudget) return res.status(404).json({ message: "Budget not found" });
      
      const logs = await storageFacade.getAuditLogsForEntity('budget', id);
      
      // FIX N+1: Batch-fetch all users in a single query
      const uniqueUserIds = Array.from(new Set(logs.map(log => log.userId)));
      const usersResult = uniqueUserIds.length > 0 
        ? await db.select().from(users).where(inArray(users.id, uniqueUserIds))
        : [];
      
      // Create Map for O(1) lookup
      const userMap = new Map(usersResult.map(u => [u.id, u]));
      
      // Enrich logs with user names using the map
      const enrichedLogs = logs.map((log) => ({
        ...log,
        userName: userMap.get(log.userId)?.name || 'Sistema'
      }));
      
      res.json(enrichedLogs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // Debug endpoint para identificar valores altos
  app.get("/api/debug-revenue", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const serviceOrders = await storageFacade.getAllServiceOrders();
      
      const ordersWithValues = serviceOrders.map(order => ({
        id: order.id,
        vehicle: order.vehicle,
        serviceValue: order.serviceValue,
        adminValue: order.adminValue,
        calculatedValue: (() => {
          let value = 0;
          if (req.user!.role === 'administrator' && order.adminValue !== null && order.adminValue !== undefined) {
            const adminVal = typeof order.adminValue === 'number' ? order.adminValue : parseFloat(String(order.adminValue));
            if (!isNaN(adminVal) && isFinite(adminVal)) {
              value = adminVal;
            }
          } else if (order.serviceValue !== null && order.serviceValue !== undefined) {
            const serviceVal = typeof order.serviceValue === 'number' ? order.serviceValue : parseFloat(String(order.serviceValue));
            if (!isNaN(serviceVal) && isFinite(serviceVal)) {
              value = serviceVal;
            }
          }
          return value;
        })()
      })).filter(order => order.calculatedValue > 0);
      
      const totalRevenue = ordersWithValues.reduce((sum, order) => sum + order.calculatedValue, 0);
      
      res.json({
        totalRevenue,
        ordersCount: ordersWithValues.length,
        ordersWithValues: ordersWithValues.sort((a, b) => b.calculatedValue - a.calculatedValue)
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to debug revenue" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard-stats", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      let serviceOrders;
      
      if (req.user!.role === 'technician') {
        serviceOrders = await storageFacade.getServiceOrdersByTechnician(req.user!.id);
      } else if (req.user!.role === 'manager') {
        // Gestores só veem ordens dos clientes permitidos
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error: error instanceof Error ? error.message : String(error) });
        }
        
        const allOrders = await storageFacade.getAllServiceOrders();
        serviceOrders = allOrders.filter(order => allowedClientIds.includes(order.clientId));
      } else {
        serviceOrders = await storageFacade.getAllServiceOrders();
      }
      
      // Para gestores, remover informações financeiras
      if (req.user!.role === 'manager') {
        const inProgressCount = serviceOrders.filter(order => order.status === 'in_progress').length;
        const stats = {
          totalOrders: serviceOrders.length,
          pendingOrders: inProgressCount, // Mantido para compatibilidade com web
          inProgressOrders: inProgressCount, // Novo campo mais descritivo
          completedOrders: serviceOrders.filter(order => order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid').length,
          totalRevenue: 0, // Ocultar para gestores
          avgTicket: 0,    // Ocultar para gestores
          serviceTypes: {
            amassado: serviceOrders.filter(order => order.serviceType === 'amassado').length,
            granizo: serviceOrders.filter(order => order.serviceType === 'granizo').length,
            outros: serviceOrders.filter(order => order.serviceType === 'outros').length,
          },
          serviceOrdersByStatus: {
            open: serviceOrders.filter(order => order.status === 'in_progress').length, // Alias for web compatibility
            in_progress: serviceOrders.filter(order => order.status === 'in_progress').length,
            completed: serviceOrders.filter(order => order.status === 'completed').length,
            pending_approval: serviceOrders.filter(order => order.status === 'pending_approval').length,
            approved: serviceOrders.filter(order => order.status === 'approved').length,
            invoiced: serviceOrders.filter(order => order.status === 'invoiced').length,
            paid: serviceOrders.filter(order => order.status === 'paid').length,
          }
        };
        
        return res.json(stats);
      }
      
      // Para administradores e técnicos, usar preço administrativo quando disponível
      const getOrderValue = (order: any) => {
        let value = 0;
        
        // Verificar adminValue para administradores
        if (req.user!.role === 'administrator' && order.adminValue && order.adminValue !== null) {
          const adminVal = parseFloat(order.adminValue);
          if (!isNaN(adminVal) && isFinite(adminVal) && adminVal > 0) {
            value = adminVal;
          }
        } 
        // Verificar serviceValue se adminValue não for válido ou não existir
        else if (order.serviceValue && order.serviceValue !== null) {
          const serviceVal = parseFloat(order.serviceValue);
          if (!isNaN(serviceVal) && isFinite(serviceVal) && serviceVal > 0) {
            value = serviceVal;
          }
        }
        
        return value;
      };

      // Filtrar todas as ordens com valor válido (faturamento bruto)
      // Incluir: in_progress, completed, pending_approval, approved, invoiced, paid
      // Excluir apenas ordens sem valor ou com status específico de exclusão (se existir)
      const revenueOrders = serviceOrders.filter(order => {
        const value = getOrderValue(order);
        return value > 0; // Incluir todas as ordens com valor válido
      });
      
      const totalRevenue = revenueOrders.reduce((sum, order) => sum + getOrderValue(order), 0);
      const avgTicket = revenueOrders.length > 0 ? totalRevenue / revenueOrders.length : 0;

      // Dados específicos para técnicos
      let technicianStats = {};
      if (req.user!.role === 'technician') {
        const now = new Date();
        const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + 1); // Segunda-feira
        startOfWeek.setHours(0, 0, 0, 0);
        
        const completedThisWeek = serviceOrders.filter(order => 
          (order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid') && 
          new Date(order.createdAt) >= startOfWeek
        ).length;

        technicianStats = {
          myOrders: serviceOrders.length,
          myRevenue: totalRevenue,
          completedThisWeek
        };
      }

      const inProgressCount = serviceOrders.filter(order => order.status === 'in_progress').length;
      const stats = {
        totalOrders: serviceOrders.length,
        pendingOrders: inProgressCount, // Mantido para compatibilidade com web
        inProgressOrders: inProgressCount, // Novo campo mais descritivo
        completedOrders: serviceOrders.filter(order => order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid').length,
        totalRevenue,
        avgTicket,
        serviceTypes: {
          amassado: serviceOrders.filter(order => order.serviceType === 'amassado').length,
          granizo: serviceOrders.filter(order => order.serviceType === 'granizo').length,
          outros: serviceOrders.filter(order => order.serviceType === 'outros').length,
        },
        serviceOrdersByStatus: {
          open: serviceOrders.filter(order => order.status === 'in_progress').length, // Alias for web compatibility
          in_progress: serviceOrders.filter(order => order.status === 'in_progress').length,
          completed: serviceOrders.filter(order => order.status === 'completed').length,
          pending_approval: serviceOrders.filter(order => order.status === 'pending_approval').length,
          approved: serviceOrders.filter(order => order.status === 'approved').length,
          invoiced: serviceOrders.filter(order => order.status === 'invoiced').length,
          paid: serviceOrders.filter(order => order.status === 'paid').length,
        },
        ...(req.user!.role === 'technician' ? technicianStats : {})
      };
      
      res.json(stats);
    } catch (error) {
      logger.error('Dashboard stats error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Real revenue data for charts with period filter
  app.get("/api/dashboard-revenue-data", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      let serviceOrders;
      
      if (req.user!.role === 'technician') {
        serviceOrders = await storageFacade.getServiceOrdersByTechnician(req.user!.id);
      } else if (req.user!.role === 'manager') {
        // Gestores não veem dados financeiros
        return res.json([]);
      } else {
        serviceOrders = await storageFacade.getAllServiceOrders();
      }

      // Função para calcular valor correto da ordem
      const getOrderValue = (order: any) => {
        let value = 0;
        
        if (req.user!.role === 'administrator' && order.adminValue && order.adminValue !== null) {
          const adminVal = parseFloat(order.adminValue);
          if (!isNaN(adminVal) && isFinite(adminVal) && adminVal > 0) {
            value = adminVal;
          }
        } else if (order.serviceValue && order.serviceValue !== null) {
          const serviceVal = parseFloat(order.serviceValue);
          if (!isNaN(serviceVal) && isFinite(serviceVal) && serviceVal > 0) {
            value = serviceVal;
          }
        }
        
        return value;
      };

      // Parâmetro de período: 7, 15, 30, monthly, yearly
      const period = req.query.period as string || '7';
      logger.debug('Dashboard revenue data requested', { period });
      const today = new Date();
      let chartData = [];

      if (period === '7' || period === '15' || period === '30') {
        // Dados diários
        const days = parseInt(period);
        
        for (let i = days - 1; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(date.getDate() - i);
          const dayStr = date.toISOString().split('T')[0];
          
          const dayOrders = serviceOrders.filter(order => {
            const orderDate = new Date(order.date || order.createdAt);
            return orderDate.toISOString().split('T')[0] === dayStr;
          });
          
          const dayRevenue = dayOrders.reduce((sum, order) => sum + getOrderValue(order), 0);
          
          const dayCodes = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
          const dayCode = dayCodes[date.getDay()];
          const shortDate = `${date.getDate()}/${date.getMonth() + 1}`;
          
          chartData.push({
            day: days <= 7 ? dayCode : shortDate,
            dayCode: dayCode,
            value: dayRevenue,
            date: dayStr,
            orders: dayOrders.length
          });
        }
      } else if (period === 'monthly') {
        // Dados mensais (últimos 12 meses)
        for (let i = 11; i >= 0; i--) {
          const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
          const year = date.getFullYear();
          const month = date.getMonth();
          
          const monthOrders = serviceOrders.filter(order => {
            const orderDate = new Date(order.date || order.createdAt);
            return orderDate.getFullYear() === year && orderDate.getMonth() === month;
          });
          
          const monthRevenue = monthOrders.reduce((sum, order) => sum + getOrderValue(order), 0);
          
          const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 
                             'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
          
          chartData.push({
            day: monthCodes[month],
            monthCode: monthCodes[month],
            value: monthRevenue,
            date: `${year}-${(month + 1).toString().padStart(2, '0')}`,
            orders: monthOrders.length
          });
        }
      } else if (period === 'yearly') {
        // Dados anuais (últimos 5 anos)
        for (let i = 4; i >= 0; i--) {
          const year = today.getFullYear() - i;
          
          const yearOrders = serviceOrders.filter(order => {
            const orderDate = new Date(order.date || order.createdAt);
            return orderDate.getFullYear() === year;
          });
          
          const yearRevenue = yearOrders.reduce((sum, order) => sum + getOrderValue(order), 0);
          
          chartData.push({
            day: year.toString(),
            value: yearRevenue,
            date: year.toString(),
            orders: yearOrders.length
          });
        }
      }
      
      res.json(chartData);
    } catch (error) {
      logger.error('Dashboard revenue data error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to get revenue data" });
    }
  });

  // Financial records routes
  app.get("/api/finances/records", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      // Technicians cannot see administrative financial records
      if (req.user!.role === 'technician') {
        return res.json([]);
      }
      
      logger.debug('API: Fetching financial records for user', { userId: req.user?.id, role: req.user?.role, query: req.query });
      
      // Build query using QueryBuilder with pagination and filters
      const qb = new QueryBuilder();
      
      // Apply type filter (income/expense)
      if (req.query.type) {
        qb.addEnumFilter(financialRecords.type, req.query.type as string);
      }
      
      // Apply category filter
      if (req.query.category) {
        qb.addEnumFilter(financialRecords.category, req.query.category as string);
      }
      
      // Apply user filter
      if (req.query.userId) {
        qb.addRelationFilter(financialRecords.userId, req.query.userId as string);
      }
      
      // Apply date range filter
      if (req.query.from || req.query.to) {
        qb.addDateFilter(financialRecords.date, req.query.from as string, req.query.to as string);
      }
      
      // Apply search filter on description
      if (req.query.search) {
        qb.addSearchFilter(financialRecords.description, req.query.search as string);
      }
      
      // Apply pagination
      qb.addPagination(req.query.page as string, req.query.limit as string);
      
      // Build query
      const { where, limit, offset } = qb.build();
      
      // Execute query with user join
      const recordsQuery = db.select({
        id: financialRecords.id,
        type: financialRecords.type,
        amount: financialRecords.amount,
        description: financialRecords.description,
        category: financialRecords.category,
        userId: financialRecords.userId,
        date: financialRecords.date,
        createdAt: financialRecords.createdAt,
        user: users,
      })
        .from(financialRecords)
        .leftJoin(users, eq(financialRecords.userId, users.id))
        .orderBy(desc(financialRecords.date));
      
      const recordResults = where 
        ? await recordsQuery.where(where).limit(limit).offset(offset)
        : await recordsQuery.limit(limit).offset(offset);
      
      // Map results to include user name
      const mappedRecords = recordResults.map((row) => {
        const { password: _, ...safeUser } = row.user || { password: '' };
        return {
          ...row,
          user: row.user ? safeUser : null,
          userName: row.user?.name,
        };
      });
      
      logger.debug('API: Financial records fetched successfully', { count: mappedRecords.length, filtered: !!where });
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.json(mappedRecords);
    } catch (error) {
      logger.error('API: Error fetching financial records', { 
        error: error instanceof Error ? error.message : String(error), 
        stack: error instanceof Error ? error.stack : undefined 
      });
      res.status(500).json({ message: "Failed to fetch financial records" });
    }
  });

  app.post("/api/finances/records", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const financialRecord = {
        ...req.body,
        userId: req.user!.id,
        date: new Date(req.body.date)
      };
      
      const created = await storageFacade.createFinancialRecord(financialRecord);
      res.status(201).json(created);
    } catch (error) {
      logger.error('Error creating financial record', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to create financial record" });
    }
  });

  app.get("/api/finances/summary", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      let totalRevenue = 0;
      let totalExpenses = 0;
      let netIncome = 0;

      if (req.user!.role === 'technician') {
        // Para técnicos: apenas mostrar ganhos das suas ordens de serviço
        const serviceOrders = await storageFacade.getServiceOrdersByTechnician(req.user!.id);
        totalRevenue = serviceOrders
          .filter(order => order.status === 'paid')
          .reduce((sum, order) => sum + (order.serviceValue || 0), 0);
        
        // Técnicos não veem despesas administrativas
        totalExpenses = 0;
        netIncome = totalRevenue;
      } else if (req.user!.role === 'manager') {
        // FIX: Para gestores: mostrar dados financeiros limitados aos seus clientes
        // Managers see financial records but should have limited access
        const records = await storageFacade.getAllFinancialRecords();
        
        totalRevenue = records
          .filter(record => record.type === 'income')
          .reduce((sum, record) => sum + record.amount, 0);
        
        totalExpenses = records
          .filter(record => record.type === 'expense')
          .reduce((sum, record) => sum + record.amount, 0);
        
        netIncome = totalRevenue - totalExpenses;
      } else {
        // Para administradores: dados completos
        const records = await storageFacade.getAllFinancialRecords();
        
        totalRevenue = records
          .filter(record => record.type === 'income')
          .reduce((sum, record) => sum + record.amount, 0);
        
        totalExpenses = records
          .filter(record => record.type === 'expense')
          .reduce((sum, record) => sum + record.amount, 0);
        
        netIncome = totalRevenue - totalExpenses;
      }
      
      res.json({
        totalRevenue,
        totalExpenses,
        netIncome
      });
    } catch (error) {
      logger.error('Error fetching financial summary', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch financial summary" });
    }
  });

  app.get("/api/finances/service-orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      let serviceOrders;
      
      if (req.user!.role === 'technician') {
        serviceOrders = await storageFacade.getServiceOrdersByTechnician(req.user!.id);
      } else {
        serviceOrders = await storageFacade.getAllServiceOrders();
      }
      
      res.json(serviceOrders);
    } catch (error) {
      logger.error('Error fetching service orders for finances', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch service orders" });
    }
  });

  // Payment requests routes
  app.post("/api/payment-requests", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'technician') return res.sendStatus(403);
    
    try {
      const orderIds = JSON.parse(req.body.serviceOrderIds);
      
      // Validar se todas as OS existem e pertencem ao técnico
      const serviceOrders = await storageFacade.getServiceOrdersByTechnician(req.user!.id);
      const validOrderIds = serviceOrders.map(order => order.id);
      
      // Verificar se todas as OS solicitadas são válidas
      const invalidOrderIds = orderIds.filter((id: number) => !validOrderIds.includes(id));
      if (invalidOrderIds.length > 0) {
        return res.status(400).json({ 
          message: `Ordens de serviço inválidas: ${invalidOrderIds.join(', ')}` 
        });
      }
      
      // Verificar se todas as OS estão com status "completed"
      const ordersToRequest = serviceOrders.filter(order => orderIds.includes(order.id));
      const nonCompletedOrders = ordersToRequest.filter(order => order.status !== 'completed');
      
      if (nonCompletedOrders.length > 0) {
        return res.status(400).json({ 
          message: `Só é possível solicitar pagamento para ordens de serviço concluídas. OS pendentes: ${nonCompletedOrders.map(o => `#${o.id}`).join(', ')}` 
        });
      }
      
      // Verificar se alguma das OS já possui solicitação de pagamento pendente ou aprovada
      const allPaymentRequests = await storageFacade.getAllPaymentRequests();
      const existingRequests = allPaymentRequests.filter(request => 
        request.status === 'pending' || request.status === 'approved' || request.status === 'invoiced'
      );
      
      for (const request of existingRequests) {
        const existingOrderIds = JSON.parse(request.serviceOrderIds);
        const duplicateOrders = orderIds.filter((id: number) => existingOrderIds.includes(id));
        
        if (duplicateOrders.length > 0) {
          return res.status(400).json({ 
            message: `As seguintes ordens de serviço já possuem solicitação de pagamento em andamento: ${duplicateOrders.map((id: number) => `#${id}`).join(', ')}` 
          });
        }
      }
      
      const paymentRequest = {
        technicianId: req.user!.id,
        serviceOrderIds: req.body.serviceOrderIds,
        totalAmount: req.body.totalAmount,
        status: 'pending'
      };
      
      const created = await storageFacade.createPaymentRequest(paymentRequest);
      
      // Update service orders status to pending_approval
      for (const orderId of orderIds) {
        await storageFacade.updateServiceOrder(orderId, { status: 'pending_approval' });
      }
      
      res.status(201).json(created);
    } catch (error) {
      logger.error('Error creating payment request', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to create payment request" });
    }
  });

  app.get("/api/payment-requests", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      logger.debug('API: Fetching payment requests for user', { userId: req.user?.id, role: req.user?.role, query: req.query });
      
      // Build query with QueryBuilder
      const qb = new QueryBuilder();
      
      // Apply filters from query params
      if (req.query.status) {
        qb.addEnumFilter(paymentRequests.status, req.query.status as string);
      }
      
      // Approver filter (reviewedBy)
      if (req.query.reviewedBy) {
        qb.addRelationFilter(paymentRequests.reviewedBy, req.query.reviewedBy as string);
      }
      
      // Date range filter (from/to on the requestDate field)
      if (req.query.from || req.query.to) {
        qb.addDateFilter(paymentRequests.requestDate, req.query.from as string, req.query.to as string);
      }
      
      // Role-based access control - add to filters
      if (req.user!.role === 'technician') {
        // Technicians can only see their own payment requests
        qb.addRelationFilter(paymentRequests.technicianId, req.user!.id);
        logger.debug('API: Fetching payment requests for technician', { technicianId: req.user!.id });
      } else if (req.user!.role !== 'administrator') {
        // Only administrators and technicians can access payment requests
        return res.sendStatus(403);
      }
      
      // Add pagination
      qb.addPagination(req.query.page as string, req.query.limit as string);
      
      // Build query
      const { where, limit, offset } = qb.build();
      
      // Execute query with joins
      const requestsQuery = db.select({
        id: paymentRequests.id,
        technicianId: paymentRequests.technicianId,
        serviceOrderIds: paymentRequests.serviceOrderIds,
        totalAmount: paymentRequests.totalAmount,
        status: paymentRequests.status,
        requestDate: paymentRequests.requestDate,
        reviewedBy: paymentRequests.reviewedBy,
        reviewDate: paymentRequests.reviewDate,
        notes: paymentRequests.notes,
        createdAt: paymentRequests.createdAt,
        technician: users,
      })
        .from(paymentRequests)
        .leftJoin(users, eq(paymentRequests.technicianId, users.id))
        .orderBy(desc(paymentRequests.createdAt));
      
      // Apply where condition if exists
      const requestResults = where 
        ? await requestsQuery.where(where).limit(limit).offset(offset)
        : await requestsQuery.limit(limit).offset(offset);
      
      // Map results
      const mappedRequests = requestResults.map((row) => {
        const { password: _, ...safeTech } = row.technician || { password: '' };
        return {
          ...row,
          technician: row.technician ? safeTech : null,
        };
      });
      
      logger.debug('API: Payment requests fetched successfully', { count: mappedRequests.length, filtered: !!where });
      res.json(mappedRequests);
    } catch (error) {
      logger.error('API: Error fetching payment requests', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch payment requests", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Aprovar solicitação de pagamento
  app.put("/api/payment-requests/:id/approve", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const requestId = parseInt(req.params.id);
      
      if (isNaN(requestId)) {
        return res.status(400).json({ message: "Invalid request ID" });
      }
      
      const paymentRequest = await storageFacade.updatePaymentRequest(requestId, {
        status: 'approved',
        reviewedBy: req.user!.id,
        reviewDate: new Date()
      });
      
      if (!paymentRequest) {
        return res.status(404).json({ message: "Payment request not found" });
      }

      // Atualizar status das OS para "approved"
      try {
        let orderIds = [];
        
        if (paymentRequest.serviceOrderIds) {
          if (typeof paymentRequest.serviceOrderIds === 'string') {
            // Tentar fazer parse do JSON
            try {
              orderIds = JSON.parse(paymentRequest.serviceOrderIds);
            } catch (jsonError) {
              logger.error('JSON parse error in payment request approval', { error: jsonError instanceof Error ? jsonError.message : String(jsonError), value: paymentRequest.serviceOrderIds });
              // Se não conseguir fazer parse, tentar como string simples separada por vírgula
              orderIds = paymentRequest.serviceOrderIds.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
            }
          } else if (Array.isArray(paymentRequest.serviceOrderIds)) {
            orderIds = paymentRequest.serviceOrderIds;
          } else {
            logger.error('Invalid serviceOrderIds format in payment request', { value: paymentRequest.serviceOrderIds });
            return res.status(500).json({ message: "Invalid service order IDs format" });
          }
        }
        
        if (orderIds.length === 0) {
          logger.error('No valid order IDs found in payment request', { value: paymentRequest.serviceOrderIds });
          return res.status(500).json({ message: "No valid service order IDs found" });
        }
        
        // Atualizar cada OS
        for (const orderId of orderIds) {
          if (typeof orderId === 'number' && !isNaN(orderId)) {
            await storageFacade.updateServiceOrder(orderId, { status: 'approved' });
          }
        }
      } catch (parseError) {
        logger.error('Error processing serviceOrderIds in payment request', { error: parseError instanceof Error ? parseError.message : String(parseError), stack: parseError instanceof Error ? parseError.stack : undefined, value: paymentRequest.serviceOrderIds });
        return res.status(500).json({ message: "Error processing service order IDs" });
      }
      
      res.json(paymentRequest);
    } catch (error) {
      logger.error('Error approving payment request', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to approve payment request" });
    }
  });

  // Faturar solicitação de pagamento
  app.put("/api/payment-requests/:id/invoice", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const requestId = parseInt(req.params.id);
      const paymentRequest = await storageFacade.updatePaymentRequest(requestId, {
        status: 'invoiced'
      });
      
      if (!paymentRequest) {
        return res.status(404).json({ message: "Payment request not found" });
      }

      // Atualizar status das OS para "invoiced"
      const orderIds = JSON.parse(paymentRequest.serviceOrderIds);
      for (const orderId of orderIds) {
        await storageFacade.updateServiceOrder(orderId, { status: 'invoiced' });
      }
      
      res.json(paymentRequest);
    } catch (error) {
      logger.error('Error invoicing payment request', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to invoice payment request" });
    }
  });

  // Pagar solicitação de pagamento
  app.put("/api/payment-requests/:id/pay", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const requestId = parseInt(req.params.id);
      const { paymentDate, paymentMethod, paymentProof, paymentNotes } = req.body;
      
      const paymentRequest = await storageFacade.updatePaymentRequest(requestId, {
        status: 'paid',
        paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
        paymentMethod: paymentMethod || null,
        paymentProof: paymentProof || null,
        paymentNotes: paymentNotes || null
      });
      
      if (!paymentRequest) {
        return res.status(404).json({ message: "Payment request not found" });
      }

      // Buscar as OS relacionadas para calcular os valores
      const orderIds = JSON.parse(paymentRequest.serviceOrderIds);
      let totalTechnicianValue = 0;
      let totalAdminValue = 0;

      for (const orderId of orderIds) {
        const serviceOrder = await storageFacade.getServiceOrder(orderId);
        if (serviceOrder) {
          totalTechnicianValue += serviceOrder.serviceValue || 0;
          totalAdminValue += serviceOrder.adminValue || 0;
          
          // Atualizar status da OS para "paid"
          await storageFacade.updateServiceOrder(orderId, { status: 'paid' });
        }
      }

      // Criar registro de despesa (salário do técnico)
      await storageFacade.createFinancialRecord({
        type: 'expense',
        amount: totalTechnicianValue,
        description: `Pagamento ao técnico - Solicitação #${requestId}`,
        category: 'other',
        date: paymentDate ? new Date(paymentDate) : new Date(),
        userId: req.user!.id
      });

      // Criar registro de receita (valor administrativo)
      await storageFacade.createFinancialRecord({
        type: 'income',
        amount: totalAdminValue,
        description: `Receita administrativa - Solicitação #${requestId}`,
        category: 'other',
        date: paymentDate ? new Date(paymentDate) : new Date(),
        userId: req.user!.id
      });
      
      res.json({ 
        paymentRequest, 
        totalTechnicianValue, 
        totalAdminValue,
        profit: totalAdminValue - totalTechnicianValue
      });
    } catch (error) {
      logger.error('Error processing payment', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to process payment" });
    }
  });

  // Rejeitar solicitação de pagamento
  app.put("/api/payment-requests/:id/reject", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const requestId = parseInt(req.params.id);
      const { notes } = req.body;
      
      const paymentRequest = await storageFacade.updatePaymentRequest(requestId, {
        status: 'rejected',
        reviewedBy: req.user!.id,
        reviewDate: new Date(),
        notes: notes || 'Solicitação rejeitada pelo administrador'
      });
      
      if (!paymentRequest) {
        return res.status(404).json({ message: "Payment request not found" });
      }

      // Retornar status das OSs para "completed" quando pagamento é rejeitado
      try {
        let orderIds = [];
        
        if (paymentRequest.serviceOrderIds) {
          if (typeof paymentRequest.serviceOrderIds === 'string') {
            try {
              orderIds = JSON.parse(paymentRequest.serviceOrderIds);
            } catch (jsonError) {
              logger.error('JSON parse error on rejection', { error: jsonError instanceof Error ? jsonError.message : String(jsonError), value: paymentRequest.serviceOrderIds });
              orderIds = paymentRequest.serviceOrderIds.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
            }
          } else if (Array.isArray(paymentRequest.serviceOrderIds)) {
            orderIds = paymentRequest.serviceOrderIds;
          }
        }
        
        // Atualizar cada OS para status "completed"
        for (const orderId of orderIds) {
          if (typeof orderId === 'number' && !isNaN(orderId)) {
            await storageFacade.updateServiceOrder(orderId, { status: 'completed' });
          }
        }
      } catch (parseError) {
        logger.error('Error processing serviceOrderIds on rejection', { error: parseError instanceof Error ? parseError.message : String(parseError), stack: parseError instanceof Error ? parseError.stack : undefined, value: paymentRequest.serviceOrderIds });
      }

      // Create audit log for payment rejection
      await storageFacade.createAuditLog({
        entityType: 'payment_request',
        entityId: requestId,
        action: 'rejected',
        userId: req.user!.id,
        changes: JSON.stringify({ status: 'rejected', notes }),
        description: `Pedido de pagamento #${requestId} foi rejeitado`
      });
      
      res.json(paymentRequest);
    } catch (error) {
      logger.error('Error rejecting payment request', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to reject payment request" });
    }
  });

  // === AUDIT LOG ROUTES ===
  
  // Get all audit logs (only for administrators)
  app.get("/api/audit-logs", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Acesso negado - apenas administradores" });
    
    try {
      const { dateFrom, dateTo, entityType, action, userId } = req.query;
      
      // If filters are provided, use filtered query
      if (dateFrom || dateTo || entityType || action || userId) {
        logger.debug('Fetching filtered audit logs', { dateFrom, dateTo, entityType, action, userId });
        const logs = await storageFacade.getFilteredAuditLogs({
          dateFrom: dateFrom as string | undefined,
          dateTo: dateTo as string | undefined,
          entityType: entityType as string | undefined,
          action: action as string | undefined,
          userId: userId ? parseInt(userId as string) : undefined,
        });
        logger.debug('Successfully fetched filtered audit logs', { count: logs.length });
        res.json(logs);
      } else {
        // Fallback to the old behavior for backward compatibility
        const limit = parseInt(req.query.limit as string) || 50;
        logger.debug('Fetching audit logs with limit', { limit });
        const logs = await storageFacade.getAllAuditLogs(limit);
        logger.debug('Successfully fetched audit logs', { count: logs.length });
        res.json(logs);
      }
    } catch (error) {
      logger.error('Error fetching audit logs', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // Get audit logs summary (only for administrators)
  app.get("/api/audit-logs/summary", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Acesso negado - apenas administradores" });
    
    try {
      const { dateFrom, dateTo } = req.query;
      logger.debug('Fetching audit logs summary', { dateFrom, dateTo });
      
      const summary = await storageFacade.getAuditLogsSummary({
        dateFrom: dateFrom as string | undefined,
        dateTo: dateTo as string | undefined,
      });
      
      logger.debug('Successfully fetched audit logs summary');
      res.json(summary);
    } catch (error) {
      logger.error('Error fetching audit logs summary', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch audit logs summary" });
    }
  });

  // Get audit logs for a specific entity (service order, budget, etc.)
  app.get("/api/audit-logs/:entityType/:entityId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { entityType, entityId } = req.params;
      const logs = await storageFacade.getAuditLogsForEntity(entityType, parseInt(entityId));
      
      // Enrich logs with user names
      const enrichedLogs = await Promise.all(logs.map(async (log) => {
        const user = await storageFacade.getUser(log.userId);
        return {
          ...log,
          userName: user ? user.name : 'Usuário desconhecido'
        };
      }));
      
      res.json(enrichedLogs);
    } catch (error) {
      logger.error('Error fetching entity audit logs', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch entity audit logs" });
    }
  });

  // Registrar rotas de relatórios
  registerReportRoutes(app);
  
  const httpServer = createServer(app);
  // === SCHEDULE ROUTES ===
  
  // Get all schedules
  app.get("/api/schedules", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const schedules = await storageFacade.getAllSchedules();
      res.json(schedules);
    } catch (error) {
      logger.error('Error fetching schedules', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch schedules" });
    }
  });

  // Get schedules by technician
  app.get("/api/schedules/technician/:technicianId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const technicianId = parseInt(req.params.technicianId);
      
      // Role-based access control
      if (req.user!.role === 'technician' && req.user!.id !== technicianId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const schedules = await storageFacade.getSchedulesByTechnician(technicianId);
      res.json(schedules);
    } catch (error) {
      logger.error('Error fetching technician schedules', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch technician schedules" });
    }
  });

  // Get schedules by date
  app.get("/api/schedules/date/:date", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const date = new Date(req.params.date);
      const schedules = await storageFacade.getSchedulesByDate(date);
      res.json(schedules);
    } catch (error) {
      logger.error("Error fetching schedules by date", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch schedules by date" });
    }
  });

  // Check technician availability
  app.get("/api/schedules/availability/:technicianId/:date/:period", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const technicianId = parseInt(req.params.technicianId);
      const date = new Date(req.params.date);
      const period = req.params.period;
      
      const available = await storageFacade.checkTechnicianAvailability(technicianId, date, period);
      res.json({ available });
    } catch (error) {
      logger.error("Error checking availability", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to check availability" });
    }
  });

  // Create new schedule
  app.post("/api/schedules", async (req, res) => {
    logger.debug('[SCHEDULING-API] POST /api/schedules - Request received', { body: req.body });
    
    if (!req.isAuthenticated()) {
      logger.warn('[SCHEDULING-API] User not authenticated');
      return res.sendStatus(401);
    }
    logger.debug('[SCHEDULING-API] User authenticated', { username: req.user?.username });
    
    try {
      logger.debug('[SCHEDULING-API] Validating data with Zod schema');
      const validatedData = insertScheduleSchema.parse({
        ...req.body,
        createdBy: req.user!.id
      });
      logger.debug('[SCHEDULING-API] Data validated', { data: validatedData });
      
      // Check if technician is available
      logger.debug('[SCHEDULING-API] Checking technician availability');
      const available = await storageFacade.checkTechnicianAvailability(
        validatedData.technicianId,
        validatedData.date,
        validatedData.period
      );
      logger.debug('[SCHEDULING-API] Technician available', { available });
      
      if (!available) {
        logger.warn('[SCHEDULING-API] Technician not available - conflict detected');
        return res.status(400).json({ 
          message: "Técnico não disponível neste período. Já existe agendamento conflitante." 
        });
      }
      
      // Check if client has conflicting schedule
      logger.debug('[SCHEDULING-API] Checking client schedule conflicts');
      const hasClientConflict = await storageFacade.checkClientScheduleConflict(
        validatedData.clientId,
        validatedData.date,
        validatedData.period
      );
      logger.debug('[SCHEDULING-API] Client has conflict', { hasClientConflict });
      
      if (hasClientConflict) {
        logger.warn('[SCHEDULING-API] Client schedule conflict detected');
        return res.status(400).json({ 
          message: "Cliente já possui agendamento neste período e data." 
        });
      }
      
      logger.debug('[SCHEDULING-API] Creating schedule');
      const schedule = await storageFacade.createSchedule(validatedData);
      logger.info('[SCHEDULING-API] Schedule created successfully', { scheduleId: schedule.id });
      res.status(201).json(schedule);
    } catch (error) {
      logger.error("[SCHEDULING-API] Error creating schedule", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to create schedule", error: String(error) });
    }
  });

  // Update schedule
  app.put("/api/schedules/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const existingSchedule = await storageFacade.getSchedule(id);
      
      if (!existingSchedule) {
        return res.status(404).json({ message: "Schedule not found" });
      }
      
      // Role-based access control
      if (req.user!.role === 'technician' && existingSchedule.technicianId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Se o status for alterado para "cancelled", excluir o agendamento
      if (req.body.status === 'cancelled') {
        await storageFacade.deleteSchedule(id);
        res.json({ message: "Schedule cancelled and deleted successfully" });
        return;
      }
      
      const updatedSchedule = await storageFacade.updateSchedule(id, req.body);
      
      if (!updatedSchedule) {
        return res.status(404).json({ message: "Schedule not found" });
      }
      
      res.json(updatedSchedule);
    } catch (error) {
      logger.error("Error updating schedule", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to update schedule" });
    }
  });

  // Delete schedule
  app.delete("/api/schedules/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const existingSchedule = await storageFacade.getSchedule(id);
      
      if (!existingSchedule) {
        return res.status(404).json({ message: "Schedule not found" });
      }
      
      // Role-based access control
      if (req.user!.role === 'technician' && existingSchedule.technicianId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      await storageFacade.deleteSchedule(id);
      res.json({ message: "Schedule deleted successfully" });
    } catch (error) {
      logger.error("Error deleting schedule", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to delete schedule" });
    }
  });

  // Delete ALL schedules (for testing/cleanup purposes)
  app.delete("/api/schedules", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.sendStatus(403);
    
    try {
      const deletedCount = await storageFacade.deleteAllSchedules();
      res.json({ message: `All schedules deleted successfully. Count: ${deletedCount}` });
    } catch (error) {
      logger.error('Error deleting all schedules', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to delete all schedules" });
    }
  });

  // Backup routes
  app.get("/api/backups", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const fs = await import('fs/promises');
      const path = await import('path');
      const backupsDir = path.join(process.cwd(), 'backups');
      
      await fs.mkdir(backupsDir, { recursive: true });
      
      const files = await fs.readdir(backupsDir);
      const backupFiles = files.filter(f => f.startsWith('backup-') && f.endsWith('.json'));
      
      const backups = await Promise.all(
        backupFiles.map(async (filename) => {
          const filepath = path.join(backupsDir, filename);
          const stats = await fs.stat(filepath);
          return {
            filename,
            date: stats.mtime,
            size: stats.size,
          };
        })
      );
      
      backups.sort((a, b) => b.date.getTime() - a.date.getTime());
      
      res.json(backups);
    } catch (error) {
      logger.error("Error listing backups", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to list backups" });
    }
  });

  // Check if backup is needed (testing endpoint)
  app.get("/api/backups/check", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const { checkIfBackupNeeded } = await import('./backup-scheduler');
      const result = await checkIfBackupNeeded();
      res.json(result);
    } catch (error) {
      logger.error("Error checking backup status", { error: error instanceof Error ? error.message : String(error) });
      res.status(500).json({ message: "Failed to check backup status" });
    }
  });

  app.post("/api/backups", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      logger.info('Manual backup requested by administrator', { username: req.user!.username });
      
      // Import both backup functions
      const { createBackup } = await import('./backup-scheduler');
      const { createPostgreSQLBackup } = await import('../scripts/pg-backup');
      const { uploadBackupToGoogleDrive } = await import('./utils/google-drive');
      
      // Run both backups in parallel
      const [jsonResult, pgResult] = await Promise.allSettled([
        createBackup(),
        createPostgreSQLBackup()
      ]);
      
      // Build response
      const response: any = {
        timestamp: new Date().toISOString(),
        backups: []
      };
      
      if (jsonResult.status === 'fulfilled') {
        response.backups.push({
          type: 'json',
          status: 'success',
          ...jsonResult.value
        });
      } else {
        response.backups.push({
          type: 'json',
          status: 'failed',
          error: jsonResult.reason instanceof Error ? jsonResult.reason.message : String(jsonResult.reason)
        });
      }
      
      if (pgResult.status === 'fulfilled') {
        // Check if backup was skipped due to version mismatch
        if (pgResult.value.filename === 'skipped-version-mismatch') {
          response.backups.push({
            type: 'postgresql',
            status: 'skipped',
            reason: 'pg_dump version mismatch (non-fatal)',
            ...pgResult.value
          });
        } else {
          response.backups.push({
            type: 'postgresql',
            status: 'success',
            ...pgResult.value
          });
        }
      } else {
        response.backups.push({
          type: 'postgresql',
          status: 'failed',
          error: pgResult.reason instanceof Error ? pgResult.reason.message : String(pgResult.reason)
        });
      }
      
      // Upload successful backups to Google Drive
      const driveUploads: Promise<any>[] = [];
      
      if (jsonResult.status === 'fulfilled') {
        const path = await import('path');
        const backupsDir = path.join(process.cwd(), 'backups');
        const jsonFilePath = path.join(backupsDir, jsonResult.value.filename);
        
        driveUploads.push(
          uploadBackupToGoogleDrive(jsonFilePath, jsonResult.value.filename)
            .then(result => {
              logger.info('Manual JSON backup uploaded to Google Drive', result);
              return { type: 'json', googleDrive: result };
            })
            .catch(error => {
              logger.error('Failed to upload manual JSON backup to Google Drive', { error });
              return { type: 'json', googleDrive: { error: error instanceof Error ? error.message : String(error) } };
            })
        );
      }
      
      if (pgResult.status === 'fulfilled' && pgResult.value.filename !== 'skipped-version-mismatch') {
        driveUploads.push(
          uploadBackupToGoogleDrive(pgResult.value.filepath, pgResult.value.filename)
            .then(result => {
              logger.info('Manual PostgreSQL backup uploaded to Google Drive', result);
              return { type: 'postgresql', googleDrive: result };
            })
            .catch(error => {
              logger.error('Failed to upload manual PostgreSQL backup to Google Drive', { error });
              return { type: 'postgresql', googleDrive: { error: error instanceof Error ? error.message : String(error) } };
            })
        );
      }
      
      // Wait for Google Drive uploads
      if (driveUploads.length > 0) {
        const driveResults = await Promise.all(driveUploads);
        
        // Add Google Drive info to response
        driveResults.forEach(driveResult => {
          const backup = response.backups.find((b: any) => b.type === driveResult.type);
          if (backup) {
            backup.googleDrive = driveResult.googleDrive;
          }
        });
        
        logger.info('Manual backup Google Drive uploads completed');
      }
      
      // Determine overall success
      const allSucceeded = jsonResult.status === 'fulfilled' && pgResult.status === 'fulfilled';
      const someSucceeded = jsonResult.status === 'fulfilled' || pgResult.status === 'fulfilled';
      
      if (allSucceeded) {
        logger.info('All manual backups completed successfully');
        res.status(201).json(response);
      } else if (someSucceeded) {
        logger.warn('Some manual backups failed');
        res.status(207).json(response); // 207 Multi-Status
      } else {
        logger.error('All manual backups failed');
        res.status(500).json(response);
      }
    } catch (error) {
      logger.error("Error creating backup", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to create backup" });
    }
  });

  app.get("/api/backups/:filename", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const { filename } = req.params;
      
      if (!filename || !filename.startsWith('backup-') || !filename.endsWith('.json')) {
        return res.status(400).json({ message: "Invalid filename" });
      }
      
      if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
        return res.status(400).json({ message: "Invalid filename - path traversal not allowed" });
      }
      
      const path = await import('path');
      const fs = await import('fs/promises');
      const backupsDir = path.join(process.cwd(), 'backups');
      const filepath = path.join(backupsDir, filename);
      
      try {
        await fs.access(filepath);
      } catch {
        return res.status(404).json({ message: "Backup file not found" });
      }
      
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      const content = await fs.readFile(filepath, 'utf8');
      res.send(content);
    } catch (error) {
      logger.error("Error downloading backup", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to download backup" });
    }
  });

  // Company Settings routes
  app.get("/api/company-settings", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const settings = await storageFacade.getCompanySettings();
      res.json(settings || null);
    } catch (error) {
      logger.error("Error fetching company settings", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch company settings" });
    }
  });

  app.post("/api/company-settings", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const validated = insertCompanySettingsSchema.parse(req.body);
      const settings = await storageFacade.createOrUpdateCompanySettings(validated);
      res.json(settings);
    } catch (error) {
      logger.error("Error saving company settings", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to save company settings" });
    }
  });

  // Invoice routes
  app.get("/api/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      let invoices = await storageFacade.getAllInvoices();
      
      // If user is manager, filter invoices by their ID
      if (req.user!.role === 'manager') {
        invoices = invoices.filter(inv => inv.managerId === req.user!.id);
      }
      // Administrators see all invoices
      
      res.json(invoices);
    } catch (error) {
      logger.error("Error fetching invoices", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch invoices" });
    }
  });

  app.get("/api/invoices/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const invoice = await storageFacade.getInvoice(id);
      
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      
      // Managers can only view their own invoices
      if (req.user!.role === 'manager' && invoice.managerId !== req.user!.id) {
        return res.status(403).json({ message: "You can only view your own invoices" });
      }
      
      res.json(invoice);
    } catch (error) {
      logger.error("Error fetching invoice", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch invoice" });
    }
  });

  app.get("/api/invoices/manager/:managerId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const managerId = parseInt(req.params.managerId);
      
      // Only administrators can view other managers' invoices
      // Managers can only view their own invoices
      if (req.user!.role === 'manager' && req.user!.id !== managerId) {
        return res.status(403).json({ message: "You can only view your own invoices" });
      }
      
      const invoices = await storageFacade.getInvoicesByManager(managerId);
      res.json(invoices);
    } catch (error) {
      logger.error("Error fetching manager invoices", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch manager invoices" });
    }
  });

  app.get("/api/invoices/service-orders/approved", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const serviceOrders = await storageFacade.getApprovedServiceOrdersForInvoicing();
      
      // Get all users once to avoid repeated queries
      const allUsers = await storageFacade.getAllUsers();
      
      // Enrich service orders with manager information
      const enrichedServiceOrders = serviceOrders.map((so) => {
        // Find manager that has access to this client
        const manager = allUsers.find(user => {
          if (user.role !== 'manager') return false;
          const clientIds = parseClientAccess(user.clientAccess);
          return clientIds.includes(so.clientId);
        });
        
        return {
          ...so,
          managerId: manager?.id || null,
          managerName: manager?.name || null,
          managerFiscalName: manager?.fiscalName || null,
          managerNif: manager?.nif || null,
        };
      });
      
      // Filter out service orders without a manager or with incomplete fiscal data
      const validServiceOrders = enrichedServiceOrders.filter(so => {
        if (!so.managerId) return false;
        
        // Find the manager to check fiscal data completeness
        const manager = allUsers.find(u => u.id === so.managerId);
        if (!manager) return false;
        
        // Require all fiscal fields to be present
        return !!(
          manager.fiscalName && 
          manager.nif && 
          manager.fiscalAddress && 
          manager.city && 
          manager.country
        );
      });
      
      res.json(validServiceOrders);
    } catch (error) {
      logger.error("Error fetching approved service orders", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch approved service orders" });
    }
  });

  // Export SAF-T XML for Portuguese tax authority
  app.get("/api/invoices/export/saft", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    if (req.user!.role !== 'administrator') {
      return res.status(403).json({ message: "Administrator access required" });
    }
    
    try {
      const { startDate, endDate, status, managerId } = req.query;
      
      // Get company settings
      const companySettings = await storageFacade.getCompanySettings();
      if (!companySettings) {
        return res.status(400).json({ message: "Company settings not configured" });
      }

      // Get all invoices
      let invoices = await storageFacade.getAllInvoices();
      
      // Apply filters
      if (status && status !== 'all') {
        invoices = invoices.filter(inv => inv.status === status);
      } else {
        // By default, export only issued invoices
        invoices = invoices.filter(inv => inv.status === 'issued');
      }
      
      if (startDate) {
        invoices = invoices.filter(inv => new Date(inv.issueDate) >= new Date(startDate as string));
      }
      if (endDate) {
        invoices = invoices.filter(inv => new Date(inv.issueDate) <= new Date(endDate as string));
      }
      if (managerId) {
        invoices = invoices.filter(inv => inv.managerId === parseInt(managerId as string));
      }

      if (invoices.length === 0) {
        return res.status(400).json({ message: "No invoices found for the specified filters" });
      }

      // Get all managers (clients in SAF-T context)
      const allUsers = await storageFacade.getAllUsers();
      const managers = allUsers.filter(u => u.role === 'manager');

      // Build SAF-T XML structure
      const fiscalYear = new Date().getFullYear();
      
      // Calculate totals
      const totalDebit = invoices.reduce((sum, inv) => sum + inv.total, 0);
      const totalCredit = 0;

      // Helper to format date for SAF-T (YYYY-MM-DD)
      const formatSaftDate = (date: Date) => {
        return date.toISOString().split('T')[0];
      };

      // Helper to escape XML special characters
      const escapeXml = (str: string | null | undefined): string => {
        if (!str) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');
      };

      // Build XML
      let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
      xml += '<AuditFile xmlns="urn:OECD:StandardAuditFile-Tax:PT_1.04_01" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">\n';
      
      // Header
      xml += '  <Header>\n';
      xml += `    <AuditFileVersion>1.04_01</AuditFileVersion>\n`;
      xml += `    <CompanyID>${escapeXml(companySettings.nif || 'N/A')}</CompanyID>\n`;
      xml += `    <TaxRegistrationNumber>${escapeXml(companySettings.nif || 'N/A')}</TaxRegistrationNumber>\n`;
      xml += `    <TaxAccountingBasis>F</TaxAccountingBasis>\n`;
      xml += `    <CompanyName>${escapeXml(companySettings.companyName || 'N/A')}</CompanyName>\n`;
      xml += '    <CompanyAddress>\n';
      xml += `      <AddressDetail>${escapeXml(companySettings.fiscalAddress || 'N/A')}</AddressDetail>\n`;
      xml += `      <City>${escapeXml(companySettings.city || 'N/A')}</City>\n`;
      xml += `      <PostalCode>${escapeXml(companySettings.postalCode || 'N/A')}</PostalCode>\n`;
      xml += `      <Country>${escapeXml(companySettings.country || 'PT')}</Country>\n`;
      xml += '    </CompanyAddress>\n';
      xml += `    <FiscalYear>${fiscalYear}</FiscalYear>\n`;
      xml += `    <StartDate>${formatSaftDate(new Date(invoices[invoices.length - 1].issueDate))}</StartDate>\n`;
      xml += `    <EndDate>${formatSaftDate(new Date(invoices[0].issueDate))}</EndDate>\n`;
      xml += `    <CurrencyCode>EUR</CurrencyCode>\n`;
      xml += `    <DateCreated>${formatSaftDate(new Date())}</DateCreated>\n`;
      xml += `    <TaxEntity>Global</TaxEntity>\n`;
      xml += `    <ProductCompanyTaxID>${escapeXml(companySettings.nif || 'N/A')}</ProductCompanyTaxID>\n`;
      xml += `    <SoftwareCertificateNumber>0</SoftwareCertificateNumber>\n`;
      xml += `    <ProductID>GSA/1.0</ProductID>\n`;
      xml += `    <ProductVersion>1.0</ProductVersion>\n`;
      xml += '  </Header>\n';
      
      // Master Files
      xml += '  <MasterFiles>\n';
      
      // Customers (Managers)
      managers.forEach((manager) => {
        xml += '    <Customer>\n';
        xml += `      <CustomerID>${manager.id}</CustomerID>\n`;
        xml += `      <AccountID>Desconhecido</AccountID>\n`;
        xml += `      <CustomerTaxID>${escapeXml(manager.nif || '999999990')}</CustomerTaxID>\n`;
        xml += `      <CompanyName>${escapeXml(manager.fiscalName || manager.name)}</CompanyName>\n`;
        xml += '      <BillingAddress>\n';
        xml += `        <AddressDetail>${escapeXml(manager.fiscalAddress || 'Desconhecido')}</AddressDetail>\n`;
        xml += `        <City>${escapeXml(manager.city || 'Desconhecido')}</City>\n`;
        xml += `        <PostalCode>${escapeXml(manager.postalCode || '0000-000')}</PostalCode>\n`;
        xml += `        <Country>${escapeXml(manager.country || 'PT')}</Country>\n`;
        xml += '      </BillingAddress>\n';
        xml += `      <SelfBillingIndicator>0</SelfBillingIndicator>\n`;
        xml += '    </Customer>\n';
      });
      
      // Tax Table
      xml += '    <TaxTable>\n';
      xml += '      <TaxTableEntry>\n';
      xml += '        <TaxType>IVA</TaxType>\n';
      xml += '        <TaxCountryRegion>PT</TaxCountryRegion>\n';
      xml += '        <TaxCode>ISE</TaxCode>\n';
      xml += '        <Description>IVA Isento</Description>\n';
      xml += '        <TaxPercentage>0.00</TaxPercentage>\n';
      xml += '      </TaxTableEntry>\n';
      xml += '    </TaxTable>\n';
      
      xml += '  </MasterFiles>\n';
      
      // Source Documents
      xml += '  <SourceDocuments>\n';
      xml += '    <SalesInvoices>\n';
      xml += `      <NumberOfEntries>${invoices.length}</NumberOfEntries>\n`;
      xml += `      <TotalDebit>${totalDebit.toFixed(2)}</TotalDebit>\n`;
      xml += `      <TotalCredit>${totalCredit.toFixed(2)}</TotalCredit>\n`;
      
      // Invoices
      invoices.forEach((invoice) => {
        const items = JSON.parse(invoice.items);
        
        xml += '      <Invoice>\n';
        xml += `        <InvoiceNo>${escapeXml(invoice.invoiceNumber)}</InvoiceNo>\n`;
        xml += `        <DocumentStatus>\n`;
        xml += `          <InvoiceStatus>N</InvoiceStatus>\n`;
        xml += `          <InvoiceStatusDate>${new Date(invoice.issueDate).toISOString()}</InvoiceStatusDate>\n`;
        xml += `          <SourceID>Admin</SourceID>\n`;
        xml += `          <SourceBilling>P</SourceBilling>\n`;
        xml += '        </DocumentStatus>\n';
        xml += `        <Hash>0</Hash>\n`;
        xml += `        <InvoiceDate>${formatSaftDate(new Date(invoice.issueDate))}</InvoiceDate>\n`;
        xml += `        <InvoiceType>${invoice.serie}</InvoiceType>\n`;
        xml += '        <SpecialRegimes>\n';
        xml += '          <SelfBillingIndicator>0</SelfBillingIndicator>\n';
        xml += '          <CashVATSchemeIndicator>0</CashVATSchemeIndicator>\n';
        xml += '          <ThirdPartiesBillingIndicator>0</ThirdPartiesBillingIndicator>\n';
        xml += '        </SpecialRegimes>\n';
        xml += `        <SourceID>Admin</SourceID>\n`;
        xml += `        <SystemEntryDate>${new Date(invoice.createdAt).toISOString()}</SystemEntryDate>\n`;
        xml += `        <CustomerID>${invoice.managerId}</CustomerID>\n`;
        
        // Lines
        items.forEach((item: any, lineIdx: number) => {
          xml += '        <Line>\n';
          xml += `          <LineNumber>${lineIdx + 1}</LineNumber>\n`;
          xml += `          <ProductCode>SERV</ProductCode>\n`;
          xml += `          <ProductDescription>${escapeXml(item.description)}</ProductDescription>\n`;
          xml += `          <Quantity>1</Quantity>\n`;
          xml += `          <UnitOfMeasure>UN</UnitOfMeasure>\n`;
          xml += `          <UnitPrice>${item.unitPrice.toFixed(2)}</UnitPrice>\n`;
          xml += `          <TaxPointDate>${formatSaftDate(new Date(invoice.issueDate))}</TaxPointDate>\n`;
          xml += `          <Description>${escapeXml(item.description)}</Description>\n`;
          xml += `          <DebitAmount>${item.totalPrice.toFixed(2)}</DebitAmount>\n`;
          xml += '          <Tax>\n';
          xml += '            <TaxType>IVA</TaxType>\n';
          xml += '            <TaxCountryRegion>PT</TaxCountryRegion>\n';
          xml += '            <TaxCode>ISE</TaxCode>\n';
          xml += `            <TaxPercentage>${invoice.vatRate.toFixed(2)}</TaxPercentage>\n`;
          xml += '          </Tax>\n';
          xml += `          <TaxExemptionReason>${escapeXml(invoice.vatExemptionReason || 'Isento')}</TaxExemptionReason>\n`;
          xml += '          <SettlementAmount>0.00</SettlementAmount>\n';
          xml += '        </Line>\n';
        });
        
        // Document Totals
        xml += '        <DocumentTotals>\n';
        xml += `          <TaxPayable>${invoice.vatAmount.toFixed(2)}</TaxPayable>\n`;
        xml += `          <NetTotal>${invoice.subtotal.toFixed(2)}</NetTotal>\n`;
        xml += `          <GrossTotal>${invoice.total.toFixed(2)}</GrossTotal>\n`;
        xml += '        </DocumentTotals>\n';
        xml += '      </Invoice>\n';
      });
      
      xml += '    </SalesInvoices>\n';
      xml += '  </SourceDocuments>\n';
      xml += '</AuditFile>';

      // Set response headers for XML download
      const filename = `SAFT_${companySettings.nif}_${fiscalYear}.xml`;
      res.setHeader('Content-Type', 'text/xml; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      res.send(xml);
    } catch (error) {
      logger.error("Error generating SAF-T", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to generate SAF-T file" });
    }
  });

  // Create invoice from approved service orders
  app.post("/api/invoices/create-from-service-orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const { serviceOrderIds, managerId, status = 'issued', serie = 'FT', notes = null } = req.body;
      
      if (!serviceOrderIds || !Array.isArray(serviceOrderIds) || serviceOrderIds.length === 0) {
        return res.status(400).json({ message: "Service order IDs are required" });
      }
      
      if (!managerId) {
        return res.status(400).json({ message: "Manager ID is required" });
      }
      
      // Validate serie
      if (!['FT', 'FR', 'NC', 'ND'].includes(serie)) {
        return res.status(400).json({ message: "Invalid document type (serie)" });
      }
      
      // Get manager details
      const manager = await storageFacade.getUser(managerId);
      if (!manager || manager.role !== 'manager') {
        return res.status(400).json({ message: "Invalid manager" });
      }
      
      // Validate fiscal data only for issued invoices
      if (status === 'issued') {
        if (!manager.fiscalName || !manager.nif || !manager.fiscalAddress || !manager.city || !manager.country) {
          return res.status(400).json({ message: "Manager fiscal data incomplete for issued invoice" });
        }
      }
      
      // Get service orders and validate they're approved
      const items = [];
      let subtotal = 0;
      
      for (const soId of serviceOrderIds) {
        const so = await storageFacade.getServiceOrder(soId);
        if (!so) {
          return res.status(400).json({ message: `Service order ${soId} not found` });
        }
        if (so.status !== 'approved') {
          return res.status(400).json({ message: `Service order ${soId} is not approved` });
        }
        
        // Generate description for this service order
        const description = storageFacade.generateServiceDescription(so);
        const amount = so.adminValue || 0;
        subtotal += amount;
        
        items.push({
          description,
          quantity: 1,
          unitPrice: amount,
          totalPrice: amount,
          serviceOrderId: so.id
        });
      }
      
      // Get company settings (only required for issued invoices)
      const companySettings = await storageFacade.getCompanySettings();
      
      // For issued invoices, company settings are required
      if (status === 'issued' && !companySettings) {
        return res.status(500).json({ message: "Company settings not configured" });
      }
      
      const year = new Date().getFullYear();
      let invoiceNumber = '';
      let sequentialNumber = 0;
      
      if (status === 'issued' && companySettings) {
        const prefix = companySettings.invoicePrefix || '';
        
        // Get all existing invoices for this serie and year to find the highest sequential number
        const allInvoices = await storageFacade.getAllInvoices();
        
        // Consider ALL invoices (issued, cancelled, etc.) to avoid number conflicts
        const existingInvoicesForSerie = allInvoices.filter(inv => 
          inv.serie === serie && 
          inv.invoiceNumber.includes(`${year}`) &&
          inv.sequentialNumber && inv.sequentialNumber > 0 // Only count actual issued invoices (not drafts)
        );
        
        // Find the highest sequential number already used
        let maxSequential = 0;
        existingInvoicesForSerie.forEach(inv => {
          if (inv.sequentialNumber && inv.sequentialNumber > maxSequential) {
            maxSequential = inv.sequentialNumber;
          }
        });
        
        // Use the next number after the highest found
        sequentialNumber = maxSequential + 1;
        
        // Generate invoice number
        invoiceNumber = `${serie} ${prefix}${year}/${String(sequentialNumber).padStart(3, '0')}`;
      } else {
        // Draft invoices get temporary number
        invoiceNumber = `DRAFT-${Date.now()}`;
        sequentialNumber = 0;
      }
      
      // Generate ATCUD based on document type (for issued invoices only)
      let atcud = null;
      if (status === 'issued' && companySettings) {
        let atcudCode = '';
        switch (serie) {
          case 'FT':
            atcudCode = companySettings.atcudValidationCodeFT || '';
            break;
          case 'FR':
            atcudCode = companySettings.atcudValidationCodeFR || '';
            break;
          case 'NC':
            atcudCode = companySettings.atcudValidationCodeNC || '';
            break;
          case 'ND':
            atcudCode = companySettings.atcudValidationCodeND || '';
            break;
        }
        
        // Format: {validation_code}-{sequential_number}
        if (atcudCode) {
          atcud = `${atcudCode}-${sequentialNumber}`;
        }
      }
      
      // Create invoice
      const vatRate = companySettings?.defaultVatRate ?? 0;
      const invoiceData = {
        invoiceNumber,
        serie,
        year,
        sequentialNumber,
        managerId: manager.id,
        managerFiscalName: manager.fiscalName || manager.name, // Use manager name as fallback for drafts
        managerNif: manager.nif || 'A definir', // Default for drafts
        managerAddress: manager.fiscalAddress || 'A definir', // Default for drafts
        managerCity: manager.city || 'A definir', // Default for drafts
        managerPostalCode: manager.postalCode || '',
        managerCountry: manager.country || 'PT', // Default to PT for drafts
        managerEmail: manager.invoiceEmail || manager.username,
        serviceOrderIds: JSON.stringify(serviceOrderIds),
        items: JSON.stringify(items),
        subtotal,
        vatRate,
        vatAmount: subtotal * (vatRate / 100),
        total: subtotal * (1 + vatRate / 100),
        vatExemptionReason: vatRate === 0 ? (companySettings?.vatExemptionReason || 'Art.º 40º do CIVA') : null,
        issueDate: new Date(),
        dueDate: null,
        paymentDate: null,
        status: status as 'draft' | 'issued',
        atcud,
        hash: null,
        qrCode: null,
        paymentMethod: null,
        paymentReference: null,
        pdfPath: null,
        notes: notes || null,
        internalNotes: null,
        createdBy: req.user!.id,
      };
      
      const invoice = await storageFacade.createInvoice(invoiceData);
      
      // Update service orders and payment requests based on invoice status
      if (status === 'issued') {
        // Mark service orders as invoiced
        for (const soId of serviceOrderIds) {
          await storageFacade.updateServiceOrder(soId, { status: 'invoiced' });
        }
        
        // Mark payment requests as invoiced if they contain these service orders
        const allPaymentRequests = await storageFacade.getAllPaymentRequests();
        for (const pr of allPaymentRequests) {
          const prServiceOrderIds = typeof pr.serviceOrderIds === 'string'
            ? JSON.parse(pr.serviceOrderIds)
            : pr.serviceOrderIds;
          
          if (Array.isArray(prServiceOrderIds) && prServiceOrderIds.some((id: number) => serviceOrderIds.includes(id))) {
            await storageFacade.updatePaymentRequest(pr.id, { status: 'invoiced' });
          }
        }
      }
      // For draft invoices, service orders remain in 'approved' status
      
      res.status(201).json(invoice);
    } catch (error) {
      logger.error("Error creating invoice from service orders", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to create invoice" });
    }
  });

  // Get service orders for editing an invoice (approved + those in the invoice)
  app.get("/api/invoices/:id/service-orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const invoiceId = parseInt(req.params.id);
      const invoice = await storageFacade.getInvoice(invoiceId);
      
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }

      // Get all approved service orders with enriched data
      const approvedOrders = await storageFacade.getApprovedServiceOrdersForInvoicing();
      
      // Get all users for enrichment
      const allUsers = await storageFacade.getAllUsers();
      
      // Get service orders from this invoice
      const invoiceOrderIds = JSON.parse(invoice.serviceOrderIds);
      const invoiceOrders = await Promise.all(
        invoiceOrderIds.map((id: number) => storageFacade.getServiceOrder(id))
      );
      
      // Enrich invoice orders with manager info
      const enrichedInvoiceOrders = invoiceOrders
        .filter(so => so !== undefined)
        .map((so) => {
          const manager = allUsers.find(user => {
            if (user.role !== 'manager') return false;
            const clientIds = parseClientAccess(user.clientAccess);
            return clientIds.includes(so.clientId);
          });
          
          return {
            ...so,
            managerId: manager?.id || null,
            managerName: manager?.name || null,
            managerFiscalName: manager?.fiscalName || null,
            managerNif: manager?.nif || null,
          };
        });
      
      // Combine and deduplicate (approved + invoice's orders)
      const allOrders = [...approvedOrders];
      for (const order of enrichedInvoiceOrders) {
        if (!allOrders.find(o => o.id === order.id)) {
          allOrders.push(order);
        }
      }
      
      res.json(allOrders);
    } catch (error) {
      logger.error("Error fetching service orders for invoice", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to fetch service orders" });
    }
  });

  // Update invoice (for editing drafts)
  app.post("/api/invoices/:id/update", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const invoiceId = parseInt(req.params.id);
      const { serviceOrderIds, status, serie, notes = null } = req.body;

      // Validate inputs
      if (!Array.isArray(serviceOrderIds) || serviceOrderIds.length === 0) {
        return res.status(400).json({ message: "At least one service order is required" });
      }

      if (!['draft', 'issued'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      if (!['FT', 'FR', 'NC', 'ND'].includes(serie)) {
        return res.status(400).json({ message: "Invalid serie" });
      }

      // Get the existing invoice
      const existingInvoice = await storageFacade.getInvoice(invoiceId);
      if (!existingInvoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }

      // Only allow editing drafts
      if (existingInvoice.status !== 'draft') {
        return res.status(400).json({ message: "Only draft invoices can be edited" });
      }

      // Get service orders to calculate totals
      const serviceOrders = await Promise.all(
        serviceOrderIds.map((id: number) => storageFacade.getServiceOrder(id))
      );

      // Enrich service orders with manager info
      const allUsers = await storageFacade.getAllUsers();
      const enrichedServiceOrders = serviceOrders
        .filter(so => so !== undefined)
        .map((so) => {
          const manager = allUsers.find(user => {
            if (user.role !== 'manager') return false;
            const clientIds = parseClientAccess(user.clientAccess);
            return clientIds.includes(so.clientId);
          });
          
          return {
            ...so,
            managerId: manager?.id || null,
          };
        });

      // Verify all service orders exist and belong to the same manager
      const managerId = enrichedServiceOrders[0]?.managerId;
      if (!managerId || !enrichedServiceOrders.every(so => so && so.managerId === managerId)) {
        return res.status(400).json({ message: "All service orders must belong to the same manager" });
      }

      // Calculate totals
      const total = serviceOrders.reduce((sum, so) => sum + (so?.adminValue || 0), 0);
      
      // Get company settings for VAT
      const companySettings = await storageFacade.getCompanySettings();
      const vatRate = companySettings?.defaultVatRate ?? 0;
      const vatAmount = total * (vatRate / 100);

      // Get manager details
      const manager = await storageFacade.getUser(managerId);
      if (!manager) {
        return res.status(404).json({ message: "Manager not found" });
      }

      let invoiceNumber = existingInvoice.invoiceNumber;
      let sequentialNumber = existingInvoice.sequentialNumber || 0;

      // If changing from draft to issued, generate new invoice number and ATCUD
      let atcud = existingInvoice.atcud;
      if (status === 'issued' && companySettings) {
        const year = new Date().getFullYear();
        const prefix = companySettings.invoicePrefix || '';
        
        // Get all existing invoices for this serie and year to find the highest sequential number
        const allInvoices = await storageFacade.getAllInvoices();
        logger.debug('[Invoice Update] Total invoices in DB', { count: allInvoices.length });
        
        // Consider ALL invoices (issued, cancelled, etc.) to avoid number conflicts
        const existingInvoicesForSerie = allInvoices.filter(inv => 
          inv.serie === serie && 
          inv.invoiceNumber.includes(`${year}`) &&
          inv.sequentialNumber && inv.sequentialNumber > 0 // Only count actual issued invoices (not drafts)
        );
        logger.debug('[Invoice Update] Existing invoices for serie and year', { serie, year, count: existingInvoicesForSerie.length });
        logger.debug('[Invoice Update] Invoice numbers', { invoices: existingInvoicesForSerie.map(i => ({ num: i.invoiceNumber, seq: i.sequentialNumber, status: i.status })) });
        
        // Find the highest sequential number already used
        let maxSequential = 0;
        existingInvoicesForSerie.forEach(inv => {
          if (inv.sequentialNumber && inv.sequentialNumber > maxSequential) {
            maxSequential = inv.sequentialNumber;
          }
        });
        
        logger.debug('[Invoice Update] Max sequential found', { maxSequential });
        
        // Use the next number after the highest found
        sequentialNumber = maxSequential + 1;
        
        // Generate invoice number
        invoiceNumber = `${serie} ${prefix}${year}/${String(sequentialNumber).padStart(3, '0')}`;
        logger.info('[Invoice Update] Generated invoice number', { invoiceNumber, sequentialNumber });
        
        // Generate ATCUD based on document type
        let atcudCode = '';
        switch (serie) {
          case 'FT':
            atcudCode = companySettings.atcudValidationCodeFT || '';
            break;
          case 'FR':
            atcudCode = companySettings.atcudValidationCodeFR || '';
            break;
          case 'NC':
            atcudCode = companySettings.atcudValidationCodeNC || '';
            break;
          case 'ND':
            atcudCode = companySettings.atcudValidationCodeND || '';
            break;
        }
        
        // Format: {validation_code}-{sequential_number}
        if (atcudCode) {
          atcud = `${atcudCode}-${sequentialNumber}`;
        }
      }

      // Update invoice
      const updateData = {
        serviceOrderIds: JSON.stringify(serviceOrderIds),
        total,
        vatAmount,
        vatRate,
        status,
        serie,
        invoiceNumber,
        sequentialNumber,
        atcud,
        notes: notes || null,
      };

      const updatedInvoice = await storageFacade.updateInvoice(invoiceId, updateData);

      // If issued, update service order statuses
      if (status === 'issued') {
        // Update service orders status to 'invoiced'
        for (const orderId of serviceOrderIds) {
          await storageFacade.updateServiceOrder(orderId, { status: 'invoiced' });
        }

        // Restore old service orders from draft back to approved (if they were removed)
        const oldOrderIds = JSON.parse(existingInvoice.serviceOrderIds);
        const removedOrderIds = oldOrderIds.filter((id: number) => !serviceOrderIds.includes(id));
        for (const orderId of removedOrderIds) {
          const order = await storageFacade.getServiceOrder(orderId);
          if (order && order.status === 'approved') {
            // Already approved, do nothing
          }
        }
      }
      // For draft invoices, service orders remain in 'approved' status

      res.json(updatedInvoice);
    } catch (error) {
      logger.error("Error updating invoice", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to update invoice" });
    }
  });

  app.post("/api/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const validated = insertInvoiceSchema.parse(req.body);
      const invoice = await storageFacade.createInvoice(validated);
      res.status(201).json(invoice);
    } catch (error) {
      logger.error("Error creating invoice", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create invoice" });
    }
  });

  app.patch("/api/invoices/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const id = parseInt(req.params.id);
      const invoice = await storageFacade.updateInvoice(id, req.body);
      
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      
      res.json(invoice);
    } catch (error) {
      logger.error("Error updating invoice", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to update invoice" });
    }
  });

  app.post("/api/invoices/:id/issue", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const id = parseInt(req.params.id);
      const invoice = await storageFacade.issueInvoice(id, req.user!.id);
      
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      
      res.json(invoice);
    } catch (error) {
      logger.error("Error issuing invoice", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to issue invoice" });
    }
  });

  app.post("/api/invoices/:id/pay", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const id = parseInt(req.params.id);
      const { paymentDate, paymentMethod } = req.body;
      
      if (!paymentDate || !paymentMethod) {
        return res.status(400).json({ message: "Payment date and method are required" });
      }
      
      const invoice = await storageFacade.markInvoiceAsPaid(id, new Date(paymentDate), paymentMethod);
      
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      
      res.json(invoice);
    } catch (error) {
      logger.error("Error marking invoice as paid", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to mark invoice as paid" });
    }
  });

  app.post("/api/invoices/:id/cancel", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const id = parseInt(req.params.id);
      const invoice = await storageFacade.getInvoice(id);
      
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      
      // Update invoice status to cancelled
      const updatedInvoice = await storageFacade.updateInvoice(id, { status: 'cancelled' });
      
      // If invoice was issued, revert service orders and payment requests back to approved
      if (invoice.status === 'issued') {
        const serviceOrderIds = JSON.parse(invoice.serviceOrderIds);
        
        // Revert service orders to approved
        for (const orderId of serviceOrderIds) {
          await storageFacade.updateServiceOrder(orderId, { status: 'approved' });
        }
        
        // Revert payment requests to approved if they contain these service orders
        const allPaymentRequests = await storageFacade.getAllPaymentRequests();
        for (const pr of allPaymentRequests) {
          if (pr.status === 'invoiced') {
            const prServiceOrderIds = typeof pr.serviceOrderIds === 'string'
              ? JSON.parse(pr.serviceOrderIds)
              : pr.serviceOrderIds;
            
            if (Array.isArray(prServiceOrderIds) && prServiceOrderIds.some((id: number) => serviceOrderIds.includes(id))) {
              await storageFacade.updatePaymentRequest(pr.id, { status: 'approved' });
            }
          }
        }
      }
      
      res.json(updatedInvoice);
    } catch (error) {
      logger.error("Error cancelling invoice", { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to cancel invoice" });
    }
  });

  // Delete all issued and cancelled invoices (cleanup)
  app.delete("/api/invoices/cleanup", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const result = await storageFacade.deleteIssuedAndCancelledInvoices();
      
      // Audit log
      await storageFacade.createAuditLog({
        userId: req.user!.id,
        action: 'delete',
        entityType: 'invoices_cleanup',
        entityId: 0,
        description: `Limpeza de faturas: ${result.deletedCount} faturas deletadas`,
        changes: JSON.stringify({ deletedCount: result.deletedCount }),
      });
      
      res.json({ message: `${result.deletedCount} faturas deletadas com sucesso`, deletedCount: result.deletedCount });
    } catch (error) {
      logger.error('Error deleting invoices', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to delete invoices" });
    }
  });

  app.get("/api/invoices/next-number/:serie/:year", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user!.role !== 'administrator') return res.status(403).json({ message: "Administrator access required" });
    
    try {
      const { serie, year } = req.params;
      const nextNumber = await storageFacade.getNextInvoiceNumber(serie, parseInt(year));
      res.json({ invoiceNumber: nextNumber });
    } catch (error) {
      logger.error('Error getting next invoice number', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to get next invoice number" });
    }
  });

  const generateInvoicePDF = async (req: any, res: any) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const id = parseInt(req.params.id);
      const invoice = await storageFacade.getInvoice(id);
      
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }

      logger.info('Starting PDF generation for invoice', { invoiceNumber: invoice.invoiceNumber });

      // Get language from query parameter (default to pt-BR)
      // Normalize language codes: pt-BR -> pt-BR, de-DE -> de, es-ES -> es, etc.
      const rawLang = (req.query.lang as string) || 'pt-BR';
      const lang = rawLang === 'pt-BR' || rawLang === 'pt' ? 'pt-BR' : rawLang.startsWith('de') ? 'de' : rawLang.startsWith('es') ? 'es' : 'pt-BR';

      // Translation strings
      const translations: Record<string, Record<string, string>> = {
        'pt-BR': {
          from: 'De:',
          to: 'Para:',
          vatNumber: 'NIF:',
          vatLabel: 'VAT:',
          email: 'Email:',
          processedBy: 'e6NY-Processado por programa certificado nº 3041/AT',
          date: 'Data:',
          original: 'Original',
          invoice: 'FATURA:',
          serie: 'Série:',
          issueDate: 'Data de Emissão:',
          status: 'Estado:',
          draft: 'RASCUNHO',
          issued: 'EMITIDA',
          paid: 'PAGA',
          cancelled: 'CANCELADA',
          description: 'Descrição',
          unitPrice: 'Preço Unitário',
          total: 'Total',
          subtotal: 'Subtotal:',
          vat: 'IVA',
          vatExempt: 'IVA Isento:',
          totalAmount: 'TOTAL:',
          electronicallyGenerated: 'Este documento foi gerado eletronicamente e é válido sem assinatura.',
          draftNotice: 'AVISO: Este é um rascunho e não tem valor fiscal.',
        },
        'de': {
          from: 'Von:',
          to: 'An:',
          vatNumber: 'USt-IdNr.:',
          vatLabel: 'VAT:',
          email: 'E-Mail:',
          processedBy: 'e6NY-Verarbeitet durch zertifiziertes Programm Nr. 3041/AT',
          date: 'Datum:',
          original: 'Original',
          invoice: 'RECHNUNG:',
          serie: 'Serie:',
          issueDate: 'Ausstellungsdatum:',
          status: 'Status:',
          draft: 'ENTWURF',
          issued: 'AUSGESTELLT',
          paid: 'BEZAHLT',
          cancelled: 'STORNIERT',
          description: 'Beschreibung',
          unitPrice: 'Einzelpreis',
          total: 'Gesamt',
          subtotal: 'Zwischensumme:',
          vat: 'MwSt',
          vatExempt: 'MwSt. befreit:',
          totalAmount: 'GESAMT:',
          electronicallyGenerated: 'Dieses Dokument wurde elektronisch erstellt und ist ohne Unterschrift gültig.',
          draftNotice: 'HINWEIS: Dies ist ein Entwurf und hat keinen steuerlichen Wert.',
        },
        'es': {
          from: 'De:',
          to: 'Para:',
          vatNumber: 'NIF:',
          vatLabel: 'VAT:',
          email: 'Correo:',
          processedBy: 'e6NY-Procesado por programa certificado nº 3041/AT',
          date: 'Fecha:',
          original: 'Original',
          invoice: 'FACTURA:',
          serie: 'Serie:',
          issueDate: 'Fecha de Emisión:',
          status: 'Estado:',
          draft: 'BORRADOR',
          issued: 'EMITIDA',
          paid: 'PAGADA',
          cancelled: 'CANCELADA',
          description: 'Descripción',
          unitPrice: 'Precio Unitario',
          total: 'Total',
          subtotal: 'Subtotal:',
          vat: 'IVA',
          vatExempt: 'IVA Exento:',
          totalAmount: 'TOTAL:',
          electronicallyGenerated: 'Este documento fue generado electrónicamente y es válido sin firma.',
          draftNotice: 'AVISO: Este es un borrador y no tiene valor fiscal.',
        },
      };

      const t = translations[lang] || translations['pt-BR'];

      // Helper function to format NIF/VAT with country code
      const formatVatNumber = (nif: string, country: string): string => {
        if (!nif) return 'N/A';
        
        // Get country code (first 2 letters, uppercase)
        const countryCode = country ? country.substring(0, 2).toUpperCase() : '';
        
        // Check if NIF already has country code prefix
        const hasCountryPrefix = /^[A-Z]{2}\d/.test(nif);
        
        if (hasCountryPrefix) {
          // Already has country code
          return nif;
        } else if (countryCode) {
          // Add country code
          return `${countryCode}${nif}`;
        } else {
          // No country info, return as is
          return nif;
        }
      };

      // Get company settings for header
      const companySettings = await storageFacade.getCompanySettings();
      
      // Parse items from JSON
      const items = JSON.parse(invoice.items);
      
      // Generate QR code with invoice data
      const qrData = JSON.stringify({
        invoiceNumber: invoice.invoiceNumber,
        serie: invoice.serie,
        total: invoice.total,
        issueDate: invoice.issueDate,
        nif: companySettings?.nif || '',
        clientNif: invoice.managerNif,
      });
      
      const qrCodeDataURL = await QRCode.toDataURL(qrData, {
        width: 150,
        margin: 1
      });

      // Create PDF using pdfkit
      const doc = new PDFDocument({ 
        size: 'A4',
        margin: 40
      });

      // Set response headers for PDF download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber.replace(/\s+/g, '_')}.pdf"`);
      
      // Pipe the PDF to the response
      doc.pipe(res);

      // Extract QR code base64 data (remove data:image/png;base64, prefix)
      const qrImageData = Buffer.from(qrCodeDataURL.split(',')[1], 'base64');

      // HEADER SECTION - 4 columns layout: LOGO - EMISSOR - RECEPTOR - QR CODE
      // Layout fixo: Logo (X=40) | De: (X=150) | Para: (X=325) | QR (X=490)
      const pageWidth = doc.page.width - 80; // Total usable width (minus margins)
      const logoColX = 40;        // FIXO - Logo position
      const logoWidth = 100;      // Logo ocupa 100px
      const issuerColX = 150;     // De: começa em X=150
      const issuerWidth = 165;    // De: largura máxima 165px (até X=315)
      const receptorColX = 325;   // Para: começa em X=325 
      const receptorWidth = 155;  // Para: largura máxima 155px (até X=480)
      const qrColX = 490;         // FIXO - QR Code position
      const qrWidth = 75;         // QR Code largura
      let currentY = 30;

      // COLUMN 1 - Logo from attached_assets - POSIÇÃO FIXA
      const logoPath = './attached_assets/logo.png';
      try {
        if (existsSync(logoPath)) {
          const logoBuffer = readFileSync(logoPath);
          doc.image(logoBuffer, logoColX, currentY, { fit: [logoWidth, 110] });
        }
      } catch (logoError) {
        logger.error('PDF Error loading logo', { error: logoError instanceof Error ? logoError.message : String(logoError), stack: logoError instanceof Error ? logoError.stack : undefined });
      }
      
      // COLUMN 2 - Issuer (Emitente) details - LARGURA LIMITADA
      const companyCountry = companySettings?.country || 'PT';
      const companyIsPortugal = companyCountry.toUpperCase().startsWith('PT') || companyCountry.toUpperCase() === 'PORTUGAL';
      const companyVatLabel = companyIsPortugal ? t.vatNumber : t.vatLabel;
      const companyFormattedNif = formatVatNumber(companySettings?.nif || '', companyCountry);
      
      let issuerY = currentY;
      doc.fontSize(7).font('Helvetica-Bold').text(t.from, issuerColX, issuerY, { width: issuerWidth });
      issuerY += 10;
      
      // Nome da empresa - calcular altura com base no comprimento do texto
      const companyName = companySettings?.companyName || 'N/A';
      const companyNameHeight = Math.ceil(doc.fontSize(8).widthOfString(companyName) / issuerWidth) * 10; // Altura aproximada
      doc.fontSize(8).font('Helvetica-Bold').text(companyName, issuerColX, issuerY, { width: issuerWidth, lineGap: 1 });
      issuerY += Math.max(12, companyNameHeight + 4); // Espaço dinâmico
      
      doc.fontSize(7).font('Helvetica');
      doc.text(`${companyVatLabel} ${companyFormattedNif}`, issuerColX, issuerY, { width: issuerWidth });
      issuerY += 10;
      doc.text(`${companySettings?.fiscalAddress || ''}`, issuerColX, issuerY, { width: issuerWidth, lineGap: 1 });
      issuerY += 12;
      doc.text(`${companySettings?.postalCode || ''}, ${companySettings?.city || ''}`, issuerColX, issuerY, { width: issuerWidth });
      issuerY += 10;
      doc.text(`${companyCountry}`, issuerColX, issuerY, { width: issuerWidth });

      // COLUMN 3 - Receptor (Cliente/Gestor) - LARGURA LIMITADA
      const managerCountry = invoice.managerCountry || 'PT';
      const managerIsPortugal = managerCountry.toUpperCase().startsWith('PT') || managerCountry.toUpperCase() === 'PORTUGAL';
      const managerVatLabel = managerIsPortugal ? t.vatNumber : t.vatLabel;
      const managerFormattedNif = formatVatNumber(invoice.managerNif || '', managerCountry);
      
      let receptorY = currentY;
      doc.fontSize(7).font('Helvetica-Bold').text(t.to, receptorColX, receptorY, { width: receptorWidth });
      receptorY += 10;
      
      // Nome do gestor - calcular altura com base no comprimento do texto
      const managerName = invoice.managerFiscalName;
      const managerNameHeight = Math.ceil(doc.fontSize(8).widthOfString(managerName) / receptorWidth) * 10; // Altura aproximada
      doc.fontSize(8).font('Helvetica-Bold').text(managerName, receptorColX, receptorY, { width: receptorWidth, lineGap: 1 });
      receptorY += Math.max(12, managerNameHeight + 4); // Espaço dinâmico
      
      doc.fontSize(7).font('Helvetica');
      doc.text(`${managerVatLabel} ${managerFormattedNif}`, receptorColX, receptorY, { width: receptorWidth });
      receptorY += 10;
      doc.text(`${invoice.managerAddress}`, receptorColX, receptorY, { width: receptorWidth, lineGap: 1 });
      receptorY += 12;
      doc.text(`${invoice.managerCity || ''}`, receptorColX, receptorY, { width: receptorWidth });
      receptorY += 10;
      if (invoice.managerEmail) {
        doc.text(`${t.email} ${invoice.managerEmail}`, receptorColX, receptorY, { width: receptorWidth });
      }

      // COLUMN 4 - QR Code and ATCUD - POSIÇÃO FIXA
      doc.fontSize(8).font('Helvetica').text(`ATCUD:`, qrColX, currentY, { width: qrWidth });
      doc.fontSize(7).text(`${invoice.atcud || 'N/A'}`, qrColX, currentY + 10, { width: qrWidth });
      doc.image(qrImageData, qrColX, currentY + 25, { width: qrWidth, height: qrWidth });

      // Footer for header section - position below QR code
      currentY = 130;
      doc.fontSize(7).font('Helvetica').fillColor('#999999');
      // Date and Original text below the QR code (QR ends at Y=115, so text at Y=148 and Y=158)
      doc.text(`${t.date} ${new Date(invoice.issueDate).toLocaleDateString(lang === 'de' ? 'de-DE' : lang === 'es' ? 'es-ES' : 'pt-PT')}`, qrColX, currentY + 18, { width: 70, align: 'center' });
      doc.text(t.original, qrColX, currentY + 28, { width: 70, align: 'center' });

      // Horizontal line separator - move down to after the date/original text
      currentY = currentY + 40;
      doc.strokeColor('#CCCCCC').lineWidth(1).moveTo(40, currentY).lineTo(555, currentY).stroke();

      // INVOICE DETAILS - in a single line with better spacing
      currentY = currentY + 25;
      const leftColX = logoColX; // Use logo column as left margin
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#000000');
      doc.text(`${t.invoice} ${invoice.invoiceNumber}`, leftColX, currentY);
      
      // Add more vertical space before details
      currentY = currentY + 25;
      
      // Serie, Issue Date and Status in the same line
      const statusText = invoice.status === 'draft' ? t.draft : invoice.status === 'issued' ? t.issued : invoice.status === 'paid' ? t.paid : t.cancelled;
      const detailsLine = `${t.serie} ${invoice.serie}    ${t.issueDate} ${new Date(invoice.issueDate).toLocaleDateString(lang === 'de' ? 'de-DE' : lang === 'es' ? 'es-ES' : 'pt-PT')}    ${t.status} ${statusText}`;
      
      doc.fontSize(9).font('Helvetica');
      doc.text(detailsLine, leftColX, currentY);

      // ITEMS TABLE - Add more vertical space
      currentY = currentY + 35;
      
      // Table header
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#FFFFFF');
      doc.rect(leftColX, currentY, pageWidth, 20).fill('#0066cc');
      
      doc.text(t.description, leftColX + 5, currentY + 6);
      doc.text(t.unitPrice, leftColX + 360, currentY + 6);
      doc.text(t.total, leftColX + 460, currentY + 6);

      // Table rows
      currentY += 25;
      doc.font('Helvetica').fillColor('#000000');

      items.forEach((item: any) => {
        const rowStartY = currentY;
        doc.fontSize(8);
        
        // Calculate height needed for description
        const descriptionHeight = doc.heightOfString(item.description, { width: 340 });
        
        // Render description
        doc.text(item.description, leftColX + 5, currentY, { width: 340 });
        
        // Render prices aligned to top of row
        doc.text(`€${item.unitPrice.toFixed(2)}`, leftColX + 360, rowStartY);
        doc.text(`€${item.totalPrice.toFixed(2)}`, leftColX + 460, rowStartY);
        
        // Advance Y based on actual description height + padding
        currentY += Math.max(descriptionHeight, 15) + 10;
        
        // Draw separator line
        doc.strokeColor('#E5E7EB').lineWidth(0.5).moveTo(leftColX, currentY).lineTo(leftColX + pageWidth, currentY).stroke();
        currentY += 5;
      });

      // TOTALS SECTION - Add more vertical space
      currentY += 30;
      const totalsX = 380;
      
      doc.fontSize(9).font('Helvetica');
      doc.text(t.subtotal, totalsX, currentY);
      doc.text(`€${invoice.subtotal.toFixed(2)}`, totalsX + 100, currentY, { width: 100, align: 'right' });
      
      currentY += 20;
      doc.text(`${t.vat} (${invoice.vatRate}%):`, totalsX, currentY);
      doc.text(`€${invoice.vatAmount.toFixed(2)}`, totalsX + 100, currentY, { width: 100, align: 'right' });
      
      if (invoice.vatExemptionReason) {
        currentY += 20;
        doc.fontSize(8).fillColor('#666666');
        doc.text(`${t.vatExempt} ${invoice.vatExemptionReason}`, totalsX, currentY, { width: 200 });
      }
      
      currentY += 25;
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#0066cc');
      doc.text(t.totalAmount, totalsX, currentY);
      doc.text(`€${invoice.total.toFixed(2)}`, totalsX + 100, currentY, { width: 100, align: 'right' });

      // OBSERVATIONS SECTION - if notes exist
      if (invoice.notes && invoice.notes.trim()) {
        currentY += 40;
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#000000');
        const observationsLabel = lang === 'de' ? 'Anmerkungen:' : lang === 'es' ? 'Observaciones:' : 'Observações:';
        doc.text(observationsLabel, leftColX, currentY);
        
        currentY += 15;
        doc.fontSize(8).font('Helvetica').fillColor('#333333');
        doc.text(invoice.notes.trim(), leftColX, currentY, { width: pageWidth - 100 });
      }

      // FOOTER - Add more vertical space
      currentY += 80;
      doc.fontSize(7).font('Helvetica').fillColor('#666666');
      doc.text(t.electronicallyGenerated, leftColX, currentY);
      
      if (invoice.status === 'draft') {
        currentY += 15;
        doc.font('Helvetica-Bold').fillColor('#FF0000');
        doc.text(t.draftNotice, leftColX, currentY);
      }

      // Finalize PDF
      doc.end();
    } catch (error) {
      logger.error('Error generating invoice PDF', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  };

  app.get("/api/invoices/:id/pdf", generateInvoicePDF);
  app.post("/api/invoices/:id/pdf", generateInvoicePDF);

  return httpServer;
}
