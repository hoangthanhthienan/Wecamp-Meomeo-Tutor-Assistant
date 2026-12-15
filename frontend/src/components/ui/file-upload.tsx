import { useId, useRef, useState } from "react";

import { cx } from "../../lib/cx";
import { Button } from "./button";
import { Icon } from "./icon";

type FileUploadProps = {
  onFiles?: (files: File[]) => void;
  title?: string;
  hint?: string;
  accept?: string;
  multiple?: boolean;
  buttonLabel?: string;
  error?: string;
  id?: string;
  className?: string;
};

export function FileUpload({
  onFiles,
  title = "Drag files here",
  hint,
  accept,
  multiple = true,
  buttonLabel = "Choose files",
  error,
  id,
  className,
}: FileUploadProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoId = useId();
  const inputId = id ?? autoId;

  function take(list: FileList | null) {
    if (list) onFiles?.(Array.from(list));
  }

  return (
    <div
      className={cx("pw-drop", dragging && "is-drag", error && "is-error", className)}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        take(event.dataTransfer.files);
      }}
    >
      <span className="pw-drop__icon">
        <Icon name="upload" size={22} />
      </span>
      <p className="pw-drop__title">{title}</p>
      {hint && (
        <p className="pw-drop__hint" id={`${inputId}-hint`}>
          {hint}
        </p>
      )}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className="pw-visually-hidden"
        multiple={multiple}
        accept={accept}
        aria-describedby={hint ? `${inputId}-hint` : undefined}
        onChange={(event) => {
          take(event.target.files);
          event.target.value = "";
        }}
      />
      <Button
        variant="secondary"
        size="sm"
        icon="upload"
        onClick={() => inputRef.current?.click()}
      >
        {buttonLabel}
      </Button>
      {error && (
        <p className="pw-field__msg pw-field__msg--error">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
