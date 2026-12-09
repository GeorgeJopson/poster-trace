import React from "react";

import type { QrPlacementDto } from "@application/dto/PosterDesignDto";
import { PosterDesignImageRules } from "@domain/campaign/design/PosterDesignImageRules";

import QrSliderField, { type SliderField } from "./_components/QrSliderField";
import styles from "./PosterDesignFields.module.css";

export type { SliderField } from "./_components/QrSliderField";

type PosterDesignFieldsProps = {
  qrPlacement: QrPlacementDto;
  /** The QR code's size can only be set once there's an image to see it on. */
  hasImage: boolean;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onQrChange: (name: SliderField, value: number) => void;
};

export default function PosterDesignFields({
  qrPlacement,
  hasImage,
  onFileChange,
  onQrChange,
}: PosterDesignFieldsProps) {
  return (
    <div className={styles.fields}>
      <label className={styles.label} htmlFor="posterImage">
        Poster design (one-page A4 PDF)
      </label>
      <input
        className={styles.input}
        id="posterImage"
        name="image"
        type="file"
        accept={PosterDesignImageRules.ALLOWED_TYPES.join(",")}
        required
        onChange={onFileChange}
      />

      <QrSliderField
        name="size"
        label="QR size"
        value={qrPlacement.size}
        unit="%"
        disabled={!hasImage}
        onChange={onQrChange}
      />
      <QrSliderField
        name="rotation"
        label="QR rotation"
        value={qrPlacement.rotation}
        unit="°"
        onChange={onQrChange}
      />
    </div>
  );
}
