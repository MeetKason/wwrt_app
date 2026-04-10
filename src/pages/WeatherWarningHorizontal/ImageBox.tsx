import { useEffect, useState } from "react";
import styles from "./index.module.less";
import axios from "axios";
import queryString from "query-string";
import { sign } from "@/lib/sign";

interface ImageBoxProps {
  data: any;
  signKey: string;
}

const ImageBox: React.FC<ImageBoxProps> = (props) => {
  const { data, signKey } = props;
  const [source, setSource] = useState<string>("");

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (data?.url) {
      const getImage = () => {
        const { DEVICE_ID } = queryString.parse(window.location.search);
        const signVal = sign(signKey);
        const payload: Record<string, unknown> = DEVICE_ID
          ? { HWID: DEVICE_ID as string, ...signVal }
          : { ...signVal };
        axios
          .get(`${data.url}?${queryString.stringify(payload)}`)
          .then((res: any) => {
            const inner = res?.data ?? res;
            const path = inner?.path1 ?? inner?.data?.path1;
            if (path) setSource(path);
          })
          .catch(() => {});
      };
      getImage();
      interval = setInterval(() => getImage(), 1000 * 60 * 30);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [data?.url, signKey]);

  return (
    <div style={{ width: "100%", height: "100%" }}>
      {source ? (
        <img className={styles.showimg} src={source} alt="" />
      ) : null}
    </div>
  );
};

export default ImageBox;
