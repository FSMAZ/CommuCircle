/** CommuCircle Design System: public API */

export { cn } from "./lib/utils";

export {
  colorPrimitives,
  semanticColor,
  space,
  typography,
  radius,
  elevation,
  shadows,
  motion,
  transitions,
  zIndex,
  breakpoints,
  containers,
  grid,
  iconGuidelines,
} from "./tokens";

export { ThemeProvider, useTheme, type ThemeMode } from "./theme/theme-provider";

export { Button, buttonVariants, type ButtonProps } from "./components/button";
export { Input, type InputProps } from "./components/input";
export { Textarea, type TextareaProps } from "./components/textarea";
export { Label } from "./components/label";
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  SelectSeparator,
} from "./components/select";
export {
  SearchInput,
  SearchInput as Search,
  type SearchInputProps,
} from "./components/search-input";
export {
  Avatar,
  AvatarRoot,
  AvatarImage,
  AvatarFallback,
  type AvatarProps,
  type AvatarSize,
} from "./components/avatar";
export { Badge, type BadgeProps } from "./components/badge";
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  type CardProps,
} from "./components/card";
export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  Modal,
  ModalTrigger,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
} from "./components/dialog";
export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetDescription,
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerTitle,
  DrawerDescription,
} from "./components/sheet";
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./components/tabs";
export {
  BottomNavigation,
  type BottomNavItem,
  type BottomNavigationProps,
} from "./components/bottom-navigation";
export {
  NavigationBar,
  type NavigationBarProps,
} from "./components/navigation-bar";
export {
  FloatingActionButton,
  type FloatingActionButtonProps,
} from "./components/floating-action-button";
export { RideCard, type RideCardProps } from "./components/ride-card";
export { UserCard, type UserCardProps } from "./components/user-card";
export { CompanyCard, type CompanyCardProps } from "./components/company-card";
export {
  VerificationBadge,
  type VerificationBadgeProps,
  type VerificationLevel,
} from "./components/verification-badge";
export {
  Skeleton,
  SkeletonText,
  SkeletonCard,
  type SkeletonProps,
} from "./components/skeleton";
export { EmptyState, type EmptyStateProps } from "./components/empty-state";
export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
} from "./components/toast";
export { Alert, type AlertProps } from "./components/alert";
