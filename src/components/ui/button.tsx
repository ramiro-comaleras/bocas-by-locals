import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "dark" | "outline" | "ghost" | "light" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-pill font-semibold transition-[background-color,box-shadow,transform,color] duration-200 ease-(--ease-soft) disabled:cursor-not-allowed disabled:opacity-60 active:translate-y-px select-none";

const variants: Record<ButtonVariant, string> = {
  // Coral con texto oscuro (contraste ~5.4:1)
  primary: "bg-coral text-mar hover:bg-coral-600 shadow-[0_6px_18px_-8px_rgb(255_138_91/0.9)]",
  dark: "bg-mar text-white hover:bg-mar-700",
  outline: "border-2 border-mar text-mar hover:bg-mar hover:text-white",
  ghost: "text-mar hover:bg-arena-50",
  light: "bg-white text-mar hover:bg-arena-50",
  danger: "bg-error text-white hover:bg-error-700",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-4 text-sm",
  md: "min-h-[48px] px-6 text-base",
  lg: "min-h-[56px] px-8 text-lg",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = "") {
  return [base, variants[variant], sizes[size], extra].filter(Boolean).join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "primary", size = "md", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
