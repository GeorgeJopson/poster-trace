import React from "react";

import styles from "./HeaderLine.module.css";

type HeaderLineProps = {
  text: string;
};

/** One line of a Header, each character its own span so it can grow on
 *  hover. */
export default function HeaderLine({
  text,
}: HeaderLineProps): React.ReactElement {
  const words = text.split(" ");

  return (
    <span className={styles.line}>
      {words.map((word, wordIndex) => (
        <span className={styles.word} key={wordIndex}>
          {Array.from(word).map((character, characterIndex) => (
            <span className={styles.character} key={characterIndex}>
              {character}
            </span>
          ))}
          {wordIndex < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}
