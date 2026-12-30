import { type ButtonIconName, buttonIconPaths } from "../../button-icons";

export function ButtonIcon({ name }: { name: ButtonIconName }) {
  return (
    <svg
      data-icon={name}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={name.length === 1 ? 3 : 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={buttonIconPaths[name]} />
    </svg>
  );
}
