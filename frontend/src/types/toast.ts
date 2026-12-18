export interface ToastActionOptions {
  label: React.ReactNode;
  altText: string;
  onClick?: () => void;
}

export interface ToastOptions {
  description: React.ReactNode;
  icon?: React.ReactNode;
  action?: ToastActionOptions;
  duration?: number;
}

export interface QueuedToast extends ToastOptions {
  id: number;
}
