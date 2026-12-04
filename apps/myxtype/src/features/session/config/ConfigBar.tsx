import clsx from "clsx";
import { useConfigBar } from "./useConfigBar";
import styles from "./config-bar.module.css";

/** The test settings: panel tabs, then the open panel's choices. */
export default function ConfigBar() {
  const { immersive, tabs, choices } = useConfigBar();

  return (
    <div className={clsx(styles.configControls, { "fade-out": immersive })}>
      <div className={styles.panels}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={clsx(styles.displayPanels, styles.controlItems, {
              [styles.activePanel]: tab.active,
            })}
            onClick={tab.onSelect}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {choices && (
        <div className={styles.panels}>
          {choices.map((choice) => (
            <button
              key={choice.key}
              className={clsx(styles.controlItems, styles.configurationPanels, {
                [styles.activePanel]: choice.active,
              })}
              onClick={choice.onSelect}
            >
              {choice.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
