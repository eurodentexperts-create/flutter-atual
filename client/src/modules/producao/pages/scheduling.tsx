import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, isToday, startOfWeek, endOfWeek } from "date-fns";
import { pt, de } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, ChevronLeft, ChevronRight, Calendar, Clock, User as UserIcon, MapPin, Car } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import type { Schedule, InsertSchedule, Client, User } from "@shared/schema";

const createScheduleFormSchema = (t: any) => z.object({
  technicianId: z.number().min(1, t('scheduling.selectTechnician')),
  clientId: z.number().min(1, t('scheduling.selectClient')),
  date: z.string().min(1, t('scheduling.selectDate')),
  period: z.enum(["morning", "afternoon", "full_day"]),
  serviceType: z.enum(["amassado", "granizo", "outros"]),
  vehicle: z.string().optional(),
  plate: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
});

type ScheduleForm = z.infer<ReturnType<typeof createScheduleFormSchema>>;

export default function Scheduling() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { user, isLoading } = useAuth();
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  
  // Get current locale for date-fns
  const currentLocale = i18n.language === 'de' ? de : pt;

  // Usar traduções dinâmicas
  const periodLabels = {
    morning: t('scheduling.periods.morning'),
    afternoon: t('scheduling.periods.afternoon'), 
    full_day: t('scheduling.periods.fullDay')
  };

  const serviceTypeLabels = {
    amassado: t('scheduling.serviceTypes.amassado'),
    granizo: t('scheduling.serviceTypes.granizo'),
    outros: t('scheduling.serviceTypes.outros')
  };

  const statusLabels = {
    scheduled: t('scheduling.status.scheduled'),
    confirmed: t('scheduling.status.confirmed'),
    completed: t('scheduling.status.completed'),
    cancelled: t('scheduling.status.cancelled')
  };

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      window.location.href = '/login';
    }
  }, [user, isLoading]);

  const form = useForm<ScheduleForm>({
    resolver: zodResolver(createScheduleFormSchema(t)),
    defaultValues: {
      technicianId: user?.role === 'technician' ? user.id : 0,
      clientId: 0,
      date: "",
      period: "morning",
      serviceType: "amassado",
      vehicle: "",
      plate: "",
      location: "",
      notes: "",
    },
  });

  // Queries - Filtrar agendamentos cancelados
  const { data: allSchedules = [] } = useQuery<(Schedule & { technician: User; client: Client; createdByUser: User })[]>({
    queryKey: ["/api/schedules"],
  });
  
  // Filtrar agendamentos cancelados no frontend como backup
  const schedules = allSchedules.filter(schedule => schedule.status !== 'cancelled');

  const { data: technicians = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    select: (users) => users.filter(u => u.role === 'technician'),
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  // Mutations
  const createScheduleMutation = useMutation({
    mutationFn: async (data: InsertSchedule) => {
      const response = await fetch("/api/schedules", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create schedule");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      toast({ title: t('scheduling.scheduleCreatedSuccess') });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: t('scheduling.createError'),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateScheduleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await fetch(`/api/schedules/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error("Failed to update schedule");
      return response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      if (variables.status === 'cancelled') {
        toast({ title: t('scheduling.scheduleCancelledSuccess') });
      } else {
        toast({ title: t('scheduling.statusUpdatedSuccess') });
      }
    },
    onError: () => {
      toast({
        title: t('scheduling.updateError'),
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ScheduleForm) => {
    createScheduleMutation.mutate({
      ...data,
      date: new Date(data.date),
      status: "scheduled" as const,
      createdBy: user?.id || 1,
      vehicle: data.vehicle || "",
    });
  };

  // Calendar logic - Corrigir para exibir semanas completas
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 }); // Domingo = 0
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getSchedulesForDate = (date: Date) => {
    return schedules.filter(schedule => 
      isSameDay(new Date(schedule.date), date) && 
      schedule.status !== 'cancelled'
    );
  };

  const previousMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const nextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    form.setValue("date", format(date, "yyyy-MM-dd"));
  };

  const handleNewSchedule = () => {
    if (selectedDate) {
      form.setValue("date", format(selectedDate, "yyyy-MM-dd"));
    }
    // Se for técnico, pré-preencher o próprio ID
    if (user?.role === 'technician') {
      form.setValue("technicianId", user.id);
    }
    setIsDialogOpen(true);
  };

  const updateScheduleStatus = (id: number, status: string) => {
    updateScheduleMutation.mutate({ id, status });
  };

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="container mx-auto p-4 max-w-7xl pb-20">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">{t('scheduling.loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!user) {
    return null;
  }

  return (
    <div className="p-4 lg:p-0 pb-20 lg:pb-0">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold gradient-text">{t('scheduling.title')}</h1>
          <p className="text-muted-foreground text-sm sm:text-base">{t('scheduling.subtitle')}</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNewSchedule} className="gradient-primary w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              {t('scheduling.newSchedule')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>{t('scheduling.createSchedule')}</DialogTitle>
            </DialogHeader>
            <div className="max-h-[70vh] overflow-y-auto pr-2">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.date')}</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="period"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.period')} {t('scheduling.form.required')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('scheduling.selectPeriod')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.entries(periodLabels).map(([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="technicianId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.technician')} {t('scheduling.form.required')}</FormLabel>
                        {user?.role === 'technician' ? (
                          <FormControl>
                            <Input 
                              value={user.name} 
                              disabled 
                              className="bg-muted" 
                            />
                          </FormControl>
                        ) : (
                          <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t('scheduling.selectTechnician')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {technicians.map((technician) => (
                                <SelectItem key={technician.id} value={technician.id.toString()}>
                                  {technician.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.client')} {t('scheduling.form.required')}</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('scheduling.selectClient')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clients.map((client) => (
                              <SelectItem key={client.id} value={client.id.toString()}>
                                {client.name} - {client.location}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="serviceType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.serviceType')} {t('scheduling.form.required')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('scheduling.selectServiceType')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(serviceTypeLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="vehicle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.vehicle')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('scheduling.form.vehiclePlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="plate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.plate')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('scheduling.form.platePlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.location')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('scheduling.form.locationPlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('scheduling.form.notes')}</FormLabel>
                        <FormControl>
                          <Textarea placeholder={t('scheduling.form.notesPlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full" disabled={createScheduleMutation.isPending}>
                    {createScheduleMutation.isPending ? t('scheduling.creating') : t('scheduling.createSchedule')}
                  </Button>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4 lg:space-y-6">
        {/* Calendar */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-5 w-5" />
                {format(currentDate, "MMMM yyyy", { locale: currentLocale })}
              </CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={previousMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={nextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-2 sm:p-4">
            <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 sm:mb-4">
              {[
                t('scheduling.dayNames.sunday'),
                t('scheduling.dayNames.monday'),
                t('scheduling.dayNames.tuesday'),
                t('scheduling.dayNames.wednesday'),
                t('scheduling.dayNames.thursday'),
                t('scheduling.dayNames.friday'),
                t('scheduling.dayNames.saturday')
              ].map((day) => (
                <div key={day} className="p-1 sm:p-2 text-center text-xs sm:text-sm font-medium text-muted-foreground">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
              {days.map((day, index) => {
                const daySchedules = getSchedulesForDate(day);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                
                return (
                  <div
                    key={day.toString()}
                    onClick={() => handleDateClick(day)}
                    className={`
                      min-h-[40px] sm:min-h-[60px] p-1 sm:p-2 border border-border rounded-lg cursor-pointer transition-colors
                      ${!isSameMonth(day, currentDate) ? "opacity-40" : ""}
                      ${isToday(day) ? "bg-primary/10 border-primary" : ""}
                      ${isSelected ? "bg-accent" : "hover:bg-accent/50"}
                    `}
                    title={`${format(day, "dd/MM/yyyy")} - ${format(day, "EEEE")}`}
                  >
                    <div className="text-xs sm:text-sm font-medium mb-1">
                      {format(day, "d")}
                    </div>
                    <div className="space-y-1">
                      {daySchedules.slice(0, 3).map((schedule) => (
                        <div
                          key={schedule.id}
                          className={`
                            text-[10px] sm:text-xs p-0.5 sm:p-1 rounded text-white truncate
                            ${schedule.period === 'full_day' ? 'bg-blue-500' : 
                              schedule.period === 'morning' ? 'bg-green-500' : 'bg-orange-500'}
                          `}
                        >
                          {schedule.technician.name.substring(0, 8)}
                        </div>
                      ))}
                      {daySchedules.length > 3 && (
                        <div className="text-[10px] sm:text-xs text-muted-foreground">
                          +{daySchedules.length - 3}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Schedule Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              {t('scheduling.schedules')}
              {selectedDate && (
                <span className="text-sm font-normal text-muted-foreground">
                  - {format(selectedDate, "dd/MM/yyyy")}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-4">
            {selectedDate ? (
              <div className="space-y-2 sm:space-y-4">
                {getSchedulesForDate(selectedDate).length > 0 ? (
                  getSchedulesForDate(selectedDate).map((schedule) => (
                    <div key={schedule.id} className="border rounded-lg p-2 sm:p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant={
                          schedule.period === 'full_day' ? 'default' :
                          schedule.period === 'morning' ? 'secondary' : 'outline'
                        }>
                          {periodLabels[schedule.period as keyof typeof periodLabels]}
                        </Badge>
                        <Badge variant={
                          schedule.status === 'completed' ? 'default' :
                          schedule.status === 'confirmed' ? 'secondary' :
                          schedule.status === 'cancelled' ? 'destructive' : 'outline'
                        }>
                          {statusLabels[schedule.status as keyof typeof statusLabels]}
                        </Badge>
                      </div>
                      
                      <div className="space-y-1 text-sm">
                        <div className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4" />
                          <span className="font-medium">{schedule.technician.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>{schedule.client.name} - {schedule.client.location}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Car className="h-4 w-4" />
                          <span>{schedule.vehicle} {schedule.plate && `(${schedule.plate})`}</span>
                        </div>
                        <div className="text-muted-foreground">
                          {serviceTypeLabels[schedule.serviceType as keyof typeof serviceTypeLabels]}
                        </div>
                        {schedule.location && (
                          <div className="text-muted-foreground">
                            {t('scheduling.details.locationLabel')} {schedule.location}
                          </div>
                        )}
                        {schedule.notes && (
                          <div className="text-muted-foreground">
                            {t('scheduling.details.notesLabel')} {schedule.notes}
                          </div>
                        )}
                      </div>

                      {user && (user.role === 'administrator' || schedule.technicianId === user.id) && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {schedule.status === 'scheduled' && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              className="text-xs"
                              onClick={() => updateScheduleStatus(schedule.id, 'confirmed')}
                            >
                              {t('scheduling.actions.confirm')}
                            </Button>
                          )}
                          {schedule.status === 'confirmed' && (
                            <Button 
                              size="sm" 
                              className="text-xs"
                              onClick={() => updateScheduleStatus(schedule.id, 'completed')}
                            >
                              {t('scheduling.actions.complete')}
                            </Button>
                          )}
                          {schedule.status !== 'cancelled' && schedule.status !== 'completed' && (
                            <Button 
                              size="sm" 
                              variant="destructive"
                              className="text-xs"
                              onClick={() => updateScheduleStatus(schedule.id, 'cancelled')}
                            >
                              {t('scheduling.actions.cancel')}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground text-sm">
                      {t('scheduling.noSchedules')}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground text-sm">
                  {t('scheduling.selectDate')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}