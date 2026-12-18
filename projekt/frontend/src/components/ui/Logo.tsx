export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="DisKrak"
      className={`${className} inline-block rounded-md bg-contain bg-center bg-no-repeat`}
      style={{ backgroundImage: "url(/logo.png)" }}
    />
  );
}
