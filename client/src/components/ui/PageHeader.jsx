import { Link } from "react-router-dom";
import Icon from "../Icon";
import { eyebrowClass, linkClass } from "./styles";

export default function PageHeader({
  backTo,
  backLabel,
  eyebrow,
  title,
  description,
  actions,
}) {
  return (
    <div>
      {backTo && (
        <Link to={backTo} className={linkClass}>
          <Icon name="arrow-left" className="h-4 w-4" />
          {backLabel}
        </Link>
      )}

      <div
        className={`flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between ${
          backTo ? "mt-6" : ""
        }`}
      >
        <div className="min-w-0">
          {eyebrow && <p className={eyebrowClass}>{eyebrow}</p>}
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-muted sm:text-base">
              {description}
            </p>
          )}
        </div>

        {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
      </div>
    </div>
  );
}
