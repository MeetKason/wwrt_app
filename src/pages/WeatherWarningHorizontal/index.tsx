import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "./index.module.less";
import warningSymbol from "@/assets/images/warning_symbol.png";
import Map from "./Map";
import { Carousel, Col, Modal, Row } from "antd";
import classNames from "classnames";
import queryString from "query-string";
import { getConfigService } from "@/services";
import { useLocation } from "react-router-dom";
import ImageBox from "./ImageBox";
import { sign } from "@/lib/sign";
import { isTauriRuntime, postNativeMessage } from "@/lib/nativeBridge";
import TempHumiCompareChart from "./TempHumiCompareChart";
import axios from "axios";
import WeatherForecast from "./WeatherForecast";
import LiveRanking from "./LiveRanking";
import PreRanking from "./PreRanking";

type RelayCommand = "AllOff" | "RedOn" | "OrangeOn" | "YellowOn" | "BlueOn";

interface ApiMeta {
  summary?: string;
  count?: number;
  light?: "red" | "orange" | "yellow" | "blue" | "" | null;
}

let deviceIdLabel = "";

const WeatherWarningReleaseTerminal: React.FC = () => {
  const location = useLocation();
  const [cnTitle, setCnTitle] = useState("气象预警发布终端");
  const [cnSceneTitle, setCnSceneTitle] = useState("");
  const [cnAdvertisingTitle, setCnAdvertisingTitle] = useState("");
  const [placeList, setPlaceList] = useState<any[]>([]);
  const [videoList, setVideoList] = useState<string[]>([]);
  const [awgShowBox, setAwgShowBox] = useState<{
    interval: number;
    list: any[];
  } | null>(null);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [columnList, setColumnList] = useState<any[]>([]);
  const [signKey, setSignKey] = useState("");
  const [totalInfo, setTotalInfo] = useState("");
  const [totalCount, setTotalCount] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [warningCurrentIndex, setWarningCurrentIndex] = useState(0);
  const scrollRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const clockRef = useRef<HTMLSpanElement>(null);
  const dayOfWeekRef = useRef<HTMLSpanElement>(null);
  const [screenStatus, setScreenStatus] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const MAX_RETRY = 3;

  const queryDeviceId = queryString.parse(location.search).DEVICE_ID as
    | string
    | undefined;

  const getScrollEl = (index: number) => {
    return (
      document.getElementById(`scroll-${index}`) || scrollRefs.current[index]
    );
  };

  const updateClock = useCallback(() => {
    const now = new Date();
    let hours: string | number = now.getHours();
    let minutes: string | number = now.getMinutes();
    let seconds: string | number = now.getSeconds();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    hours = hours < 10 ? `0${hours}` : hours;
    minutes = minutes < 10 ? `0${minutes}` : minutes;
    seconds = seconds < 10 ? `0${seconds}` : seconds;
    const time = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    const dayOfWeek = now.getDay();
    const daysOfWeek = ["日", "一", "二", "三", "四", "五", "六"];
    const dayOfWeekString = `星期${daysOfWeek[dayOfWeek]}`;
    if (clockRef.current) {
      clockRef.current.textContent = time;
    }
    if (dayOfWeekRef.current) {
      dayOfWeekRef.current.textContent = dayOfWeekString;
    }
    window.setTimeout(updateClock, 1000);
  }, []);

  useEffect(() => {
    updateClock();
  }, [updateClock]);

  const getConfig = useCallback(() => {
    const { DEVICE_ID } = queryString.parse(location.search);
    deviceIdLabel = (DEVICE_ID as string) || "";
    const payload = DEVICE_ID ? { HWID: DEVICE_ID } : {};
    getConfigService(payload)
      .then((res: any) => {
        const data = res?.data ?? res;
        void postNativeMessage(data?.factory?.data ?? "YJJ-2");
        localStorage.setItem("config", JSON.stringify(data));
        setCnTitle(data?.title?.data ?? "气象预警发布终端");
        setCnSceneTitle(data?.column_config?.data?.list?.[0]?.[0]?.name ?? "");
        setCnAdvertisingTitle(
          data?.column_config?.data?.list?.[2]?.[0]?.name ?? ""
        );
        setAwgShowBox({
          interval: 3000,
          list: data?.column_config?.data?.list?.[1] ?? [],
        });
        void postNativeMessage(data?.factory?.data ?? "YJJ-2");
        setColumnList(data?.column_config?.data?.list ?? []);
        setSignKey(data?.signkey?.data ?? "");
      })
      .catch(() => {});
  }, [location.search]);

  useEffect(() => {
    getConfig();
  }, [getConfig]);

  useEffect(() => {
    if (columnList.length === 0) return;
    const sceneCol = columnList[0]?.[0];
    const adCol = columnList[2]?.[0];
    if (sceneCol) getPlaceList(sceneCol);
    if (adCol) getAdvertisingVideo(adCol);
    const interval = window.setInterval(() => {
      if (sceneCol) getPlaceList(sceneCol);
    }, 1000 * 60 * 3);
    const interval2 = window.setInterval(() => {
      if (adCol) getAdvertisingVideo(adCol);
    }, 1000 * 60 * 10);
    return () => {
      clearInterval(interval);
      clearInterval(interval2);
    };
  }, [columnList, signKey]);

  const getLastLightColor = (): ApiMeta["light"] | null => {
    try {
      const stored = localStorage.getItem("lastLightColor");
      return stored ? (JSON.parse(stored) as ApiMeta["light"]) : null;
    } catch {
      return null;
    }
  };

  const setLastLightColor = (color: ApiMeta["light"]) => {
    try {
      localStorage.setItem("lastLightColor", JSON.stringify(color));
    } catch {
      /* ignore */
    }
  };

  const sendRelayCommand = (command: RelayCommand) => {
    try {
      forceFullScreen();
      if (command === "RedOn") {
        forceFullScreen();
      }
      void postNativeMessage(command);
    } catch {
      /* ignore */
    }
  };

  const forceFullScreen = () => {
    setScreenStatus(true);
    window.setTimeout(() => setScreenStatus(false), 15000);
  };

  const handleRelayControl = (lightColor?: ApiMeta["light"]) => {
    if (!window.FlutterBridge && !isTauriRuntime()) {
      return;
    }
    window.setTimeout(() => {
      if (!lightColor) {
        sendRelayCommand("AllOff");
        return;
      }
      const commandMap: Record<string, RelayCommand> = {
        red: "RedOn",
        orange: "OrangeOn",
        yellow: "YellowOn",
        blue: "BlueOn",
      };
      const command = commandMap[lightColor];
      if (command) {
        sendRelayCommand("AllOff");
        window.setTimeout(() => sendRelayCommand(command), 5000);
      }
    }, 1000);
  };

  const handleDataSetting = (data: any[], meta: ApiMeta) => {
    setPlaceList(data);
    setTotalInfo(meta.summary ?? "");
    setTotalCount(meta.count ?? 0);
  };

  const getPlaceList = (d: any) => {
    if (!d?.url || !signKey) return;
    const { DEVICE_ID } = queryString.parse(location.search);
    const signVal = sign(signKey);
    const payload: Record<string, unknown> = DEVICE_ID
      ? { HWID: DEVICE_ID as string, ...signVal }
      : { ...signVal };
    const sep = d.url.includes("?") ? "&" : "?";
    axios
      .get(`${d.url}${sep}${queryString.stringify(payload)}`)
      .then(({ data, meta }: any) => {
        handleDataSetting(data ?? [], meta ?? {});
        const lastColor = getLastLightColor();
        const currentColor = meta?.light as ApiMeta["light"];
        if (currentColor !== lastColor) {
          setLastLightColor(currentColor);
          handleRelayControl(currentColor);
        }
      })
      .catch(() => {});
  };

  const getAdvertisingVideo = (adColumn: any) => {
    if (!adColumn?.url || !signKey) return;
    const { DEVICE_ID } = queryString.parse(location.search);
    const signVal = sign(signKey);
    const payload: Record<string, unknown> = DEVICE_ID
      ? { HWID: DEVICE_ID as string, ...signVal }
      : { ...signVal };
    const sep = adColumn.url.includes("?") ? "&" : "?";
    axios
      .get(`${adColumn.url}${sep}${queryString.stringify(payload)}`)
      .then(({ data }: any) => {
        const list: string[] = (data ?? []).map((item: any) => item.url);
        setVideoList((prev) => {
          if (
            prev.length === list.length &&
            prev.every((u, i) => u === list[i])
          ) {
            return prev;
          }
          return list;
        });
      })
      .catch(() => {});
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoList.length === 0) return;
    const handleEnded = () => {
      setCurrentIndex((prev) => (prev + 1) % videoList.length);
    };
    video.addEventListener("ended", handleEnded);
    return () => video.removeEventListener("ended", handleEnded);
  }, [videoList]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoList.length === 0) return;
    const currentVideoUrl = videoList[currentIndex];
    let isMounted = true;

    video.pause();
    video.removeAttribute("src");
    video.load();

    const attemptPlay = async () => {
      try {
        video.muted = true;
        await video.play();
        if (isMounted) setRetryCount(0);
      } catch {
        if (!isMounted) return;
        if (retryCount < MAX_RETRY) {
          window.setTimeout(() => {
            if (isMounted) setRetryCount((p) => p + 1);
          }, 2000);
        } else {
          setRetryCount(0);
          setCurrentIndex((prev) => (prev + 1) % videoList.length);
        }
      }
    };

    const loadTimer = window.setTimeout(() => {
      if (!isMounted) return;
      video.src = currentVideoUrl;
      video.load();
      void attemptPlay();
    }, 500);

    const handleError = () => {
      const err = video.error;
      if (err?.code === 2 || err?.code === 4) {
        if (isMounted) setRetryCount((p) => p + 1);
      }
    };

    video.addEventListener("error", handleError);

    return () => {
      isMounted = false;
      clearTimeout(loadTimer);
      video.removeEventListener("error", handleError);
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [currentIndex, videoList, retryCount]);

  const playVideo = () => {
    const video = videoRef.current;
    if (video) video.muted = false;
  };

  useEffect(() => {
    let intervalId: number | null = null;
    let timeoutId: number | undefined;
    const startScroll = () => {
      if (intervalId != null) window.clearInterval(intervalId);
      const scrollEl = getScrollEl(warningCurrentIndex);
      if (!scrollEl) return;
      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll <= 0) return;
      const scrollOffset = 20;
      const targetScroll = maxScroll + Math.min(scrollOffset, maxScroll * 0.1);
      let scrollPos = 0;
      intervalId = window.setInterval(() => {
        scrollPos += 1;
        scrollEl.scrollTop = scrollPos;
        if (scrollPos >= targetScroll) {
          if (intervalId != null) window.clearInterval(intervalId);
          intervalId = null;
          timeoutId = window.setTimeout(() => {
            scrollEl.scrollTop = 0;
            startScroll();
          }, 1000) as unknown as number;
        }
      }, 60) as unknown as number;
    };
    timeoutId = window.setTimeout(() => startScroll(), 1000) as unknown as number;
    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (intervalId != null) window.clearInterval(intervalId);
    };
  }, [warningCurrentIndex, placeList[warningCurrentIndex]?.note]);

  useEffect(() => {
    scrollRefs.current = {};
  }, [placeList]);

  const titleLong = (text: string) => text.length > 16;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const handleSourceError = () => {
      if (retryCount > 3) return;
      window.setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % videoList.length);
        setRetryCount((p) => p + 1);
      }, 1000);
    };
    video.addEventListener("error", handleSourceError);
    return () => video.removeEventListener("error", handleSourceError);
  }, [currentIndex, videoList, retryCount]);

  return (
    <div className={styles.layout}>
      <div className={styles.header}>
        <div className={styles.title}>
          <div className={styles.cn}>{cnTitle}</div>
        </div>
        <div className={styles.clock}>
          <span ref={clockRef} />
          <span ref={dayOfWeekRef} />
        </div>
      </div>

      <div className={styles.scene}>
        <div className={styles.title}>{cnSceneTitle}</div>
        {placeList.length > 0 ? (
          <Carousel
            autoplay
            afterChange={(idx) => setWarningCurrentIndex(idx)}
            autoplaySpeed={30 * 1000}
          >
            {placeList.map((item: any, i: number) => (
              <div className={styles.weatherCard} key={i}>
                <div className={styles.weatherCardContent}>
                  <Row>
                    <Col span={8}>
                      <div className={styles.left}>
                        <div
                          style={{
                            height: "53px",
                            margin: "auto",
                            display: "flex",
                            marginTop: "56px",
                          }}
                        >
                          <img
                            src={warningSymbol}
                            alt=""
                            style={{ width: "58px", height: "71px" }}
                          />
                          <div style={{ marginLeft: "10px" }}>
                            <div className={styles.weatherCardItemTitle}>
                              {totalInfo}
                            </div>
                            <div className={styles.total}>{totalCount}条</div>
                          </div>
                        </div>
                      </div>
                    </Col>
                    <Col span={16} style={{ display: "flex" }}>
                      <div className={styles.right}>
                        <div className={styles.time}>{item.sender ?? ""}</div>
                        <div> {item.publishtime ?? ""}</div>
                        <div
                          className={
                            titleLong(item.title ?? "")
                              ? styles.text2
                              : styles.text
                          }
                        >
                          {item.title}
                        </div>
                      </div>
                      <div className={styles.icon}>
                        {item.icon && <img src={item.icon} alt="" />}
                      </div>
                    </Col>
                  </Row>
                </div>
                <div
                  className={classNames(
                    styles.description,
                    item.severity && styles[item.severity as string]
                  )}
                  style={{ height: "280px", overflow: "hidden" }}
                >
                  <div
                    className={styles.scrollText}
                    id={`scroll-${i}`}
                    ref={(el) => {
                      if (el) scrollRefs.current[i] = el;
                    }}
                    style={{ height: "280px", overflowY: "auto" }}
                  >
                    <div className={styles.note}> {item.note}</div>
                    {item.guide && (
                      <>
                        <div className={styles.defense}>防御指南：</div>
                        <div>{item.guide}</div>
                      </>
                    )}
                    {item.noWarn && (
                      <div className={styles.noWarn}>{item.noWarn}</div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </Carousel>
        ) : (
          <div className={styles.noData}>暂无预警信息</div>
        )}
      </div>

      <div className={styles.mapCluster}>
        <div className={styles.forecastTitle}>
          {(awgShowBox?.list ?? []).map((item: any, idx: number) => (
            <div
              key={idx}
              className={classNames(
                styles.title,
                idx === carouselIdx && styles.activated
              )}
            >
              {item.name}
            </div>
          ))}
        </div>
        <Carousel
          autoplay
          autoplaySpeed={30 * 1000}
          afterChange={(current) => setCarouselIdx(current)}
        >
          {(awgShowBox?.list ?? []).map((item: any, idx: number) => (
            <div key={idx} className={styles.forecastCard}>
              <div className={styles.cardWrapper}>
                {item.type === "amap" && (
                  <Map
                    deviceId={queryDeviceId}
                    data={item}
                    signKey={signKey}
                  />
                )}
                {item.type === "image" && (
                  <ImageBox data={item} signKey={signKey} />
                )}
                {item.type === "temrhu" && (
                  <TempHumiCompareChart data={item} signKey={signKey} />
                )}
                {item.type === "forecast" && (
                  <WeatherForecast data={item} signKey={signKey} />
                )}
                {item.type === "ranking_tem" && (
                  <LiveRanking data={item} signKey={signKey} />
                )}
                {item.type === "ranking_pre" && (
                  <PreRanking data={item} signKey={signKey} />
                )}
              </div>
            </div>
          ))}
        </Carousel>
      </div>

      <div className={styles.advertising}>
        <div className={styles.title}>{cnAdvertisingTitle}</div>
        <div className={styles.forecastCard}>
          <video
            ref={videoRef}
            className={styles.video}
            src={videoList[currentIndex]}
            autoPlay
            muted
            preload="auto"
            poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            playsInline
            crossOrigin="anonymous"
            onClick={() => playVideo()}
          />
        </div>
      </div>

      <div className={styles.footer}>
        <span className={styles.deviceId}>{deviceIdLabel}</span>
        <span className={styles.text}>
          陕ICP备2022013422号-2 陕西中盛睿达信息技术有限公司
        </span>
        <span />
      </div>

      <Modal
        open={screenStatus}
        onCancel={() => setScreenStatus(false)}
        footer={null}
        width={658}
        centered
        className={styles.screenModal}
      >
        <div className={styles.screen}>强制霸屏</div>
      </Modal>
    </div>
  );
};

export default WeatherWarningReleaseTerminal;
