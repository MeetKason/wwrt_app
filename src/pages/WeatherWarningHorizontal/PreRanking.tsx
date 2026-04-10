import { useEffect, useState } from "react";
import styles from "./index.module.less";
import axios from "axios";
import queryString from "query-string";
import { sign } from "@/lib/sign";
import { Col, Row } from "antd";

interface PreRankingProps {
  data: any;
  signKey: string;
}

const PreRanking: React.FC<PreRankingProps> = (props) => {
  const { data, signKey } = props;
  const [oneHourAccumulatedRainfall, setOneHourAccumulatedRainfall] = useState<
    any[]
  >([]);
  const [sixHourAccumulatedRainfall, setSixHourAccumulatedRainfall] = useState<
    any[]
  >([]);
  const [
    twentyFourHourAccumulatedRainfall,
    setTwentyFourHourAccumulatedRainfall,
  ] = useState<any[]>([]);
  const [updateTime, setUpdateTime] = useState<string>("");
  const [rankingTitle, setRankingTitle] = useState<Record<string, string>>({});
  const [types, setTypes] = useState<string[]>([]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (data?.url) {
      const getRain = () => {
        const { DEVICE_ID } = queryString.parse(window.location.search);
        const signVal = sign(signKey);
        const payload: Record<string, unknown> = DEVICE_ID
          ? { HWID: DEVICE_ID as string, ...signVal }
          : { ...signVal };
        axios
          .get(`${data.url}&${queryString.stringify(payload)}`)
          .then((res: any) => {
            const body = res?.data !== undefined ? res : res;
            const d = body.data ?? body;
            const m = body.meta ?? {};
            if (d && typeof d === "object" && Object.keys(d).length > 0) {
              const precipitationTypes = Object.keys(d);
              setTypes(precipitationTypes);
              setRankingTitle(m.ranking_descriptions ?? {});
              const precipitationData = precipitationTypes.map((t) => d[t]);
              setOneHourAccumulatedRainfall(precipitationData[0] ?? []);
              setSixHourAccumulatedRainfall(precipitationData[1] ?? []);
              setTwentyFourHourAccumulatedRainfall(
                precipitationData[2] ?? []
              );
            }
            setUpdateTime(m.date ?? "");
          })
          .catch(() => {});
      };
      getRain();
      interval = setInterval(() => getRain(), 1000 * 60 * 10);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [data?.url, signKey]);

  const t0 = types[0];
  const t1 = types[1];
  const t2 = types[2];

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <div className={styles.updateTime}>更新时间: {updateTime}</div>
      <Row gutter={16}>
        <Col span={8}>
          <div className={styles.typeTitle}>
            {t0 ? rankingTitle[t0] : ""}
          </div>
          {oneHourAccumulatedRainfall?.map((item, index) => (
            <div className={styles.liveList} key={index}>
              <Row style={{ width: "100%" }}>
                <Col
                  span={18}
                  style={{
                    textAlign: "center",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span className={styles.liveListTitle}>
                    {item.device_name}
                  </span>
                </Col>
                <Col span={6}>
                  <span className={styles.liveListValue}>{item.value}</span>
                </Col>
              </Row>
            </div>
          ))}
        </Col>
        <Col span={8}>
          <div className={styles.typeTitle}>
            {t1 ? rankingTitle[t1] : ""}
          </div>
          {sixHourAccumulatedRainfall?.map((item, index) => (
            <div className={styles.liveList} key={index}>
              <Row style={{ width: "100%" }}>
                <Col
                  span={18}
                  style={{
                    textAlign: "center",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span className={styles.liveListTitle}>
                    {item.device_name}
                  </span>
                </Col>
                <Col span={6}>
                  <span className={styles.liveListValue}>{item.value}</span>
                </Col>
              </Row>
            </div>
          ))}
        </Col>
        <Col span={8}>
          <div className={styles.typeTitle}>
            {t2 ? rankingTitle[t2] : ""}
          </div>
          {twentyFourHourAccumulatedRainfall?.map((item, index) => (
            <div className={styles.liveList} key={index}>
              <Row style={{ width: "100%" }}>
                <Col
                  span={18}
                  style={{
                    textAlign: "center",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span className={styles.liveListTitle}>
                    {item.device_name}
                  </span>
                </Col>
                <Col span={6}>
                  <span className={styles.liveListValue}>{item.value}</span>
                </Col>
              </Row>
            </div>
          ))}
        </Col>
      </Row>
    </div>
  );
};

export default PreRanking;
