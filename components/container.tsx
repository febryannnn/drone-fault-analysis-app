export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <main className={`mx-auto w-full max-w-[1180px] px-4 pb-20 pt-8 md:px-6 md:pt-10 ${className}`}>{children}</main>;
}
