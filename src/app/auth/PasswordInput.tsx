import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./auth.module.css";

export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  const label =
    props.name === "confirm_password" ? "Parola tekrarını" : "Parolayı";

  return (
    <div className={styles.passwordWrap}>
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className={styles.passwordToggle}
        onClick={() => setVisible((current) => !current)}
        aria-label={`${label} ${visible ? "gizle" : "göster"}`}
        aria-controls={props.id}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
