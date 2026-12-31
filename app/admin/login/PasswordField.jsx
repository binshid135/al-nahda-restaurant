"use client";

import { useState } from "react";

export default function PasswordField() {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <label>
        Password
        <input
          type={visible ? "text" : "password"}
          name="password"
          required
          autoComplete="current-password"
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={visible}
          onChange={(event) => setVisible(event.target.checked)}
        />
        Show password
      </label>
    </>
  );
}
