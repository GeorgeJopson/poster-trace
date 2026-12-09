import { QrPlacement } from "@domain/campaign/design/QrPlacement";

import styles from "./QrSliderField.module.css";

/** The QR placement values set with a slider. */
export type SliderField = "size" | "rotation";

type QrSliderFieldProps = {
  name: SliderField;
  label: string;
  value: number;
  unit: string;
  disabled?: boolean;
  onChange: (name: SliderField, value: number) => void;
};

/** A labelled slider for one QR placement value, showing its value. */
export default function QrSliderField({
  name,
  label,
  value,
  unit,
  disabled,
  onChange,
}: QrSliderFieldProps) {
  return (
    <>
      <label className={styles.label} htmlFor={name}>
        {label}
      </label>
      <div className={styles.sliderWrapper}>
        <input
          className={styles.slider}
          id={name}
          type="range"
          min={QrPlacement.RANGES[name].min}
          max={QrPlacement.RANGES[name].max}
          step={QrPlacement.RANGES[name].step}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(name, parseFloat(event.target.value))}
        />
        <output className={styles.sliderValue} htmlFor={name}>
          {value.toFixed(1)}
          {unit}
        </output>
      </div>
    </>
  );
}
