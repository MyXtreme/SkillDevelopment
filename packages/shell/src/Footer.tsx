import clsx from "clsx";

export interface FooterProps {
  immersive: boolean;
}

export function Footer({ immersive }: FooterProps) {
  return (
    <footer className={clsx("section", { "fade-out": immersive })} id="footer">
      <div className="container">
        <div className="placeholder1"></div>
        <div className="placeholder1"></div>
        <div className="placeholder1"></div>
      </div>
      <div className="container">
        <div className="placeholder1"></div>
        <div className="placeholder1"></div>
      </div>
    </footer>
  );
}
