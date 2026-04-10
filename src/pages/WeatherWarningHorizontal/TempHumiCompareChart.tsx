import React, { useEffect, useRef, useState } from "react";
import * as echarts from "echarts";
import axios from "axios";
import styles from "./index.module.less";
import { sign } from "@/lib/sign";
import queryString from "query-string";
import { API_PATH } from "@/services";

let myChart: echarts.ECharts | null = null;

interface TempHumiCompareChartProps {
  data: any;
  signKey: string;
}

const TempHumiCompareChart: React.FC<TempHumiCompareChartProps> = (props) => {
  const { data, signKey } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [chartMeta, setChartMeta] = useState<any>({});

  useEffect(() => {
    const dom = ref.current;
    if (!dom) return;
    myChart = echarts.init(dom, undefined, {
      renderer: "canvas",
      useDirtyRect: false,
    });

    let interval: ReturnType<typeof setInterval> | undefined;
    if (data?.link) {
      const signVal = sign(signKey);
      const getData = () => {
        axios
          .get(
            `${API_PATH}${data.link}?${queryString.stringify({ ...signVal })}`
          )
          .then((values: any) => {
            const payload = values?.data !== undefined ? values : { data: [], meta: {} };
            setChartData(payload.data ?? []);
            setChartMeta(payload.meta ?? {});
          })
          .catch(() => {});
      };
      getData();
      interval = setInterval(() => getData(), 1000 * 60 * 30);
    }

    const onResize = () => myChart?.resize();
    window.addEventListener("resize", onResize);

    return () => {
      if (interval) clearInterval(interval);
      window.removeEventListener("resize", onResize);
      myChart?.dispose();
      myChart = null;
    };
  }, [data?.link, signKey]);

  useEffect(() => {
    if (!myChart || !chartData?.length) return;

    let xData: any[] = chartData[0].list.map((o: any) => o.k);
    let sData: any[] = [];
    const span = chartMeta?.fixedpoints ?? 8;
    const ss = chartMeta?.interval ?? 3000;

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "cross", crossStyle: { color: "#999" } },
      },
      grid: { left: "10px", right: "10px", containLabel: true },
      legend: {
        textStyle: { color: "rgba(245, 250, 255, 0.85)" },
      },
      xAxis: [
        {
          type: "category",
          data: xData,
          axisPointer: { type: "shadow" },
          axisLabel: {
            interval: 0,
            color: "rgba(245, 250, 255, 0.85)",
          },
        },
      ],
      yAxis: [
        {
          type: "value",
          name: "温度(℃)",
          min: -50,
          max: 50,
          interval: 10,
          axisLabel: {
            formatter: "{value} °C",
            color: "rgba(245, 250, 255, 0.85)",
          },
          nameTextStyle: { color: "rgba(245, 250, 255, 0.85)" },
        },
        {
          type: "value",
          name: "相对湿度(%)",
          min: 0,
          max: 100,
          interval: 10,
          axisLabel: {
            formatter: "{value} %",
            color: "rgba(245, 250, 255, 0.85)",
          },
          nameTextStyle: { color: "rgba(245, 250, 255, 0.85)" },
        },
      ],
      dataZoom: [
        {
          show: false,
          realtime: true,
          type: "slider",
          startValue: 0,
          endValue: span - 1,
          right: "3%",
          left: "3%",
          height: 10,
          xAxisIndex: 0,
        },
        {
          type: "inside",
          xAxisIndex: 0,
          zoomOnMouseWheel: false,
          moveOnMouseMove: false,
        },
      ],
      series: chartData.map((item: any) => ({
        name: item.label,
        type: item.type === "tem" ? "bar" : "line",
        yAxisIndex: item.type === "tem" ? 0 : 1,
        data: item.list.map((i: any) => i.v),
        itemStyle: { color: item.color },
      })),
    };

    myChart.setOption(option);

    chartData.forEach((item: any) => {
      sData.push(item.list.map((i: any) => i.v));
    });

    let s = false;
    const tick = setInterval(() => {
      if (!myChart) return;
      if (s) {
        xData = chartData[0].list.map((o: any) => o.k);
        sData = [];
        chartData.forEach((item: any) => {
          sData.push(item.list.map((i: any) => i.v));
        });
        s = false;
      } else {
        let i = 0;
        while (i < 3) {
          if (xData.length > span) {
            xData.shift();
            sData.forEach((row) => row.shift());
          } else {
            s = true;
            break;
          }
          i++;
        }
      }

      myChart.setOption({
        xAxis: { data: [...xData] },
        series: chartData.map((item: any, idx: number) => ({
          name: item.label,
          type: item.type === "tem" ? "bar" : "line",
          yAxisIndex: item.type === "tem" ? 0 : 1,
          data: sData[idx],
        })),
      });
    }, ss);

    return () => clearInterval(tick);
  }, [chartData, chartMeta]);

  return <div className={styles.chartContainer} ref={ref} />;
};

export default TempHumiCompareChart;
