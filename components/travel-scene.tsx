import Image from "next/image";
import styles from "./travel-scene.module.css";

export default function TravelScene({ code }: { code: string }) {
  return (
    <div className={styles.scene} data-tower={code === "AE" || undefined}>
      <Image
        src={`/travel-landmarks/${code.toLowerCase()}.svg`}
        alt=""
        fill
        unoptimized
        loading="eager"
        className={styles.art}
      />
    </div>
  );
}
