import { Search, Target, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export function Pill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"pill " + tone}>{children}</span>;
}

export function Button({
  children,
  onClick,
  primary = false,
  small = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  small?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={
        "button " + (primary ? "primary " : "") + (small ? "small" : "")
      }
    >
      {children}
    </button>
  );
}

export function Empty({
  text = "Aucun résultat pour ces critères.",
}: {
  text?: string;
}) {
  return (
    <div className="empty">
      <Search size={26} />
      <p>{text}</p>
    </div>
  );
}

export function Card({
  title,
  kicker,
  action,
  children,
  className = "",
}: {
  title?: string;
  kicker?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"card " + className}>
      {title && (
        <div className="card-heading">
          <div>
            <h2>{title}</h2>
            {kicker && <p>{kicker}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => {
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="modal"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal-inner">
        <div className="modal-heading">
          <h2>{title}</h2>
          <button
            className="icon-button"
            aria-label="Fermer la fenêtre"
            onClick={close}
          >
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Stat({
  label,
  value,
  delta,
  caption,
  icon: Icon,
}: {
  label: string;
  value: string;
  delta: string;
  caption: string;
  icon: typeof Target;
  index?: number;
}) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span>{label}</span>
        <Icon size={18} />
      </div>
      <strong>{value}</strong>
      <div className="stat-bottom">
        <span className={"delta " + (delta.startsWith("-") ? "negative" : "")}>
          {delta}
        </span>
        <span>{caption}</span>
      </div>
    </div>
  );
}
