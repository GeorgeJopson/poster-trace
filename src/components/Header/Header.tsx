import HeaderLine from "./_components/HeaderLine";
import styles from "./Header.module.css";

const VARIANT_ELEMENTS = {
  title: "h1",
  heading: "h2",
} as const;

type HeaderProps = {
  children: string;
  variant: "title" | "heading";
  className?: string;
};

export default function Header({
  children,
  variant = "heading",
  className,
}: HeaderProps) {
  const Element = VARIANT_ELEMENTS[variant];
  const combinedClassName = [styles.base, styles[variant], className]
    .filter(Boolean)
    .join(" ");

  return (
    <Element className={combinedClassName}>
      {children.split("\n").map((line, lineIndex) => (
        <HeaderLine text={line} key={lineIndex} />
      ))}
    </Element>
  );
}
