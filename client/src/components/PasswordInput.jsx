import { useState } from "react";
import Icon from "./Icon";
import { inputClass } from "./ui/styles";

// Password field with a Show / Hide button. Other props go to the <input>.
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${inputClass} pr-24`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-ink transition hover:bg-brand-soft"
      >
        <Icon name={visible ? "eye-off" : "eye"} className="h-4 w-4" />
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
