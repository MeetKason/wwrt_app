import React, { memo, useEffect, useRef, useState } from "react";
import styles from "./index.module.less";
import { Col, Row } from "antd";
import ComboChart from "./ComboChart";
import * as echarts from "echarts";
import queryString from "query-string";
import axios from "axios";
import { sign } from "@/lib/sign";

import h from "@/assets/images/h.webp";
import a from "@/assets/images/a.webp";
import w from "@/assets/images/w.webp";
import r from "@/assets/images/r.webp";
import d from "@/assets/images/d.webp";
import tIcon from "@/assets/images/t_icon.webp";
import sunIcon from "@/assets/images/sun.png";
import sunriseIcon from "@/assets/images/sunrise.webp";
import sunsetIcon from "@/assets/images/sunset.webp";

const WeatherForecast: React.FC<{ data: any; signKey: string }> = memo(
  (props) => {
    const { data, signKey } = props;
    const [weatherData, setWeatherData] = useState<any>(null);
    const [meta, setMeta] = useState<any>(null);
    const sunRef = useRef<HTMLDivElement>(null);
    const sunChartRef = useRef<echarts.ECharts | null>(null);

    useEffect(() => {
      if (!data?.url || !signKey) return;
      const fetchData = () => {
        const { DEVICE_ID } = queryString.parse(window.location.search);
        const signVal = sign(signKey);
        const payload: Record<string, unknown> = DEVICE_ID
          ? { HWID: DEVICE_ID as string, ...signVal }
          : { ...signVal };
        axios
          .get(`${data.url}?${queryString.stringify(payload)}`)
          .then(({ data: d, meta: m }: any) => {
            setWeatherData(d);
            setMeta(m);
          })
          .catch(() => {});
      };
      fetchData();
      const interval = setInterval(fetchData, 30 * 60 * 1000);
      return () => clearInterval(interval);
    }, [data?.url, signKey]);

    useEffect(() => {
      if (!weatherData) return;
      const dom = sunRef.current;
      if (!dom) return;

      const buildOption = () => {
        const arc: number[][] = [];
        for (let i = 0; i <= 180; i += 10) {
          const rad = i * (Math.PI / 180);
          arc.push([Math.cos(rad), Math.sin(rad)]);
        }

        function calculateSunAngle(
          date: Date,
          sunriseTime: string,
          sunsetTime: string
        ) {
          const [sunriseHour, sunriseMinute] = sunriseTime.split(":").map(Number);
          const [sunsetHour, sunsetMinute] = sunsetTime.split(":").map(Number);
          const sunriseDate = new Date(date);
          sunriseDate.setHours(sunriseHour, sunriseMinute, 0, 0);
          const sunsetDate = new Date(date);
          sunsetDate.setHours(sunsetHour, sunsetMinute, 0, 0);
          const dayDuration = +sunsetDate - +sunriseDate;
          const currentPos = +date - +sunriseDate;
          let sunRatio = currentPos / dayDuration;
          sunRatio = Math.max(0, Math.min(1, sunRatio));
          return 180 * (1 - sunRatio);
        }

        const sunriseStr =
          weatherData?.["sun"]?.sunrist_time?.last ?? "06:00";
        const sunsetStr = weatherData?.["sun"]?.sunset_time?.last ?? "18:00";
        const sunAngle = calculateSunAngle(
          new Date(),
          sunriseStr,
          sunsetStr
        );
        const sunRad = sunAngle * (Math.PI / 180);
        const sunX = Math.cos(sunRad);
        const sunY = Math.sin(sunRad);

        return {
          xAxis: { min: -1.2, max: 1.2, show: false },
          yAxis: { min: -0.2, max: 1.2, show: false },
          grid: { top: 20, bottom: 20, left: 15, right: 15 },
          series: [
            {
              type: "line" as const,
              data: arc,
              symbol: "none",
              lineStyle: {
                type: "dashed",
                width: 3,
                color: "#fff",
              },
            },
            {
              type: "scatter" as const,
              symbol: `image://${sunIcon}`,
              symbolSize: 40,
              data: [[sunX, sunY]],
              z: 100,
              itemStyle: { opacity: 1 },
            },
            {
              type: "scatter" as const,
              symbol: `image://${sunriseIcon}`,
              symbolSize: 35,
              label: {
                show: true,
                formatter: `日出:${sunriseStr}`,
                position: "bottom" as const,
                color: "#fff",
                fontSize: 18,
                fontFamily:
                  "JiangChengXieHei, PingFang SC, Microsoft YaHei, sans-serif",
              },
              z: 100,
              itemStyle: { opacity: 1 },
              data: [[-1, 0]],
            },
            {
              type: "scatter" as const,
              symbol: `image://${sunsetIcon}`,
              symbolSize: 35,
              label: {
                show: true,
                formatter: `日落:${sunsetStr}`,
                position: "bottom" as const,
                color: "#fff",
                fontSize: 18,
                fontFamily:
                  "JiangChengXieHei, PingFang SC, Microsoft YaHei, sans-serif",
              },
              z: 100,
              itemStyle: { opacity: 1 },
              data: [[1, 0]],
            },
          ],
          graphic: [
            {
              type: "text" as const,
              left: "center",
              top: "40%",
              style: {
                text: `${meta?.area ?? ""}`,
                fill: "#fff",
                font: "16px JiangChengXieHei, PingFang SC, Microsoft YaHei, sans-serif",
                textAlign: "center",
              },
            },
            {
              type: "text" as const,
              left: "center",
              top: "50%",
              style: {
                text: `${
                  weatherData?.["rt"]?.length !== 0
                    ? weatherData?.["rt"]?.tem?.last
                    : "--"
                }℃`,
                fill: "#fff",
                textAlign: "center",
                fontWeight: "700",
                fontSize: 40,
                fontFamily:
                  "Source-KeynoteartHanss, PingFang SC, Microsoft YaHei, sans-serif",
              },
            },
          ],
        };
      };

      const ensureChart = () => {
        if (!dom.isConnected) return null;
        let chart = sunChartRef.current;
        if (!chart || chart.isDisposed()) {
          chart?.dispose();
          chart = echarts.init(dom, undefined, {
            renderer: "canvas",
            useDirtyRect: false,
          });
          sunChartRef.current = chart;
        }
        chart.setOption(buildOption(), true);
        chart.resize();
        return chart;
      };

      const onWinResize = () => sunChartRef.current?.resize();
      window.addEventListener("resize", onWinResize);

      let ro: ResizeObserver | null = null;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(() => {
          const { clientWidth, clientHeight } = dom;
          if (clientWidth < 2 || clientHeight < 2) return;
          ensureChart();
        });
        ro.observe(dom);
      }

      // Carousel hides inactive slides (0×0): init/resize when layout is ready
      const tryInit = () => {
        ensureChart();
        requestAnimationFrame(() => {
          sunChartRef.current?.resize();
        });
      };
      tryInit();
      const t0 = window.setTimeout(tryInit, 100);
      const t1 = window.setTimeout(tryInit, 400);

      return () => {
        window.removeEventListener("resize", onWinResize);
        ro?.disconnect();
        clearTimeout(t0);
        clearTimeout(t1);
        sunChartRef.current?.dispose();
        sunChartRef.current = null;
      };
    }, [weatherData, meta]);

    return (
      <div style={{ height: "100%", width: "100%" }}>
        <Row style={{ height: "100%" }}>
          <Col
            className={styles.echartLeft}
            style={{ height: "100%" }}
            span={9}
          >
            <div>更新时间：{meta?.date}</div>
            <div className={styles.sunChartArea}>
              <div
                className={`${styles.chartContainer} ${styles.sunChartHost}`}
                ref={sunRef}
              />
            </div>
            <div className={styles.elements}>
              <div className={styles.elementsRow}>
                <div className={styles.element}>
                  <div className={styles.elementIcon}>
                    <img
                      src={tIcon}
                      style={{ width: "32px", height: "32px" }}
                      alt=""
                    />
                  </div>
                  <div className={styles.elementValue}>
                    {weatherData?.["rt"]?.length !== 0
                      ? weatherData?.["rt"]?.tem?.last
                      : "--"}
                    ℃
                  </div>
                  <div className={styles.elementTitle}>温度</div>
                </div>
                <div className={styles.element}>
                  <div className={styles.elementIcon}>
                    <img
                      src={h}
                      style={{ width: "32px", height: "32px" }}
                      alt=""
                    />
                  </div>
                  <div className={styles.elementValue}>
                    {weatherData?.["rt"]?.length !== 0
                      ? weatherData?.["rt"]?.rhu?.last
                      : "--"}
                    %
                  </div>
                  <div className={styles.elementTitle}>湿度</div>
                </div>
                <div className={styles.element}>
                  <div className={styles.elementIcon}>
                    <img
                      src={a}
                      style={{ width: "32px", height: "32px" }}
                      alt=""
                    />
                  </div>
                  <div className={styles.elementValue}>
                    {weatherData?.["rt"]?.length !== 0
                      ? weatherData?.["rt"]?.prs?.last
                      : "--"}
                    hpa
                  </div>
                  <div className={styles.elementTitle}>气压</div>
                </div>
                <div className={styles.element}>
                  <div className={styles.elementIcon}>
                    <img
                      src={w}
                      style={{ width: "32px", height: "32px" }}
                      alt=""
                    />
                  </div>
                  <div className={styles.elementValue}>
                    {weatherData?.["rt"]?.length !== 0
                      ? weatherData?.["rt"]?.win_s_avg_10mi?.last
                      : "--"}
                    m/s
                  </div>
                  <div className={styles.elementTitle}>风速</div>
                </div>
                <div className={styles.element}>
                  <div className={styles.elementIcon}>
                    <img
                      src={d}
                      style={{ width: "32px", height: "32px" }}
                      alt=""
                    />
                  </div>
                  <div className={styles.elementValue}>
                    {weatherData?.["rt"]?.length !== 0
                      ? weatherData?.["rt"]?.win_d_avg_10mi?.last
                      : "--"}
                  </div>
                  <div className={styles.elementTitle}>风向</div>
                </div>
                <div className={styles.element}>
                  <div className={styles.elementIcon}>
                    <img
                      src={r}
                      style={{ width: "32px", height: "32px" }}
                      alt=""
                    />
                  </div>
                  <div className={styles.elementValue}>
                    {weatherData?.["rt"]?.length !== 0
                      ? weatherData?.["rt"]?.pre?.last
                      : "--"}
                    mm
                  </div>
                  <div className={styles.elementTitle}>降水量</div>
                </div>
              </div>
            </div>
          </Col>
          <Col style={{ height: "100%" }} span={15}>
            {weatherData?.["forecast"] && (
              <ComboChart data={weatherData?.["forecast"]} />
            )}
          </Col>
        </Row>
      </div>
    );
  }
);

export default WeatherForecast;
