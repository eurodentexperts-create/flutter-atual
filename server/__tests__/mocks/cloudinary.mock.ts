import { vi } from 'vitest';

export const mockCloudinaryUpload = vi.fn();
export const mockCloudinaryDestroy = vi.fn();

const mockCloudinary = {
  config: vi.fn(),
  uploader: {
    upload: mockCloudinaryUpload,
    destroy: mockCloudinaryDestroy,
  },
};

vi.mock('cloudinary', () => ({
  v2: mockCloudinary,
}));

export const resetCloudinaryMocks = () => {
  mockCloudinaryUpload.mockReset();
  mockCloudinaryDestroy.mockReset();
};

export const mockSuccessfulUpload = (url: string = 'https://res.cloudinary.com/test/image/upload/v123/test.jpg') => {
  mockCloudinaryUpload.mockResolvedValue({
    public_id: 'gsa_uploads/test123',
    secure_url: url,
    width: 800,
    height: 600,
    format: 'jpg',
  });
};

export const mockFailedUpload = (error: string = 'Upload failed') => {
  mockCloudinaryUpload.mockRejectedValue(new Error(error));
};
