// Logo als Rasterbild (public/brand/, erzeugt mit npm run brand-assets). Die SVG bleibt Vektor-Master;
// ihre Weichzeichner sind für die Darstellung auf der Seite zu teuer (verzögerte das LCP um ~0,8 s).
const WIDTHS = [192, 320, 480, 640, 960]; // wie LOGO_WIDTHS in scripts/build-brand-assets.mjs
const srcSet = (ext: string) => WIDTHS.map((w) => `/brand/logo-${w}.${ext} ${w}w`).join(", ");

type BrandLogoProps = { sizes: string; className?: string; alt?: string; priority?: boolean };

export function BrandLogo({ sizes, className, alt = "BONN·2000", priority = false }: BrandLogoProps) {
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet("webp")} sizes={sizes} />
      <img
        src="/brand/logo-640.webp"
        alt={alt}
        width={1012}
        height={1012}
        sizes={sizes}
        className={className}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
      />
    </picture>
  );
}
