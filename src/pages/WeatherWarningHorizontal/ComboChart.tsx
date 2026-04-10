import React, { memo, useEffect, useRef } from "react";
import * as echarts from "echarts";
import styles from "./index.module.less";

let myChart: echarts.ECharts | null = null;

interface ComboChartProps {
  data: any;
}

const ComboChart: React.FC<ComboChartProps> = memo((props) => {
  const { data } = props;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dom = ref.current;
    if (!dom) return;
    myChart = echarts.init(dom, undefined, {
      renderer: "canvas",
      useDirtyRect: false,
    });
    const onResize = () => myChart?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      myChart?.dispose();
      myChart = null;
    };
  }, []);

  useEffect(() => {
    if (!data || !myChart) return;

    const localdata: any = {
      rain: [],
      tem_max: [],
      tem_min: [],
      time: [],
      icon: [],
      text: [],
    };
    data.forEach((item: any) => {
      localdata.rain.push(item.pre ?? 0);
      localdata.tem_max.push(Number(item.tem_max));
      localdata.tem_min.push(Number(item.tem_min));
      localdata.time.push(`${item.date}日`);
      localdata.icon.push(item.icon);
      localdata.text.push(item.text);
    });

    const colors = ["#FFD600", "#349EFF", "#27D3E2"];
    const splitNumber = 5;

    function calMax(arr: number[]) {
      const min = Math.min.apply(null, arr);
      const max = Math.max.apply(null, arr);
      const interval = (max - min) / splitNumber;
      return Math.ceil(max + interval);
    }

    function calMin(arr: number[]) {
      const min = Math.min.apply(null, arr);
      const max = Math.max.apply(null, arr);
      const interval = (max - min) / splitNumber;
      return min === 0 ? min : Math.floor(min - interval);
    }

    const richMap: Record<string, any> = {};
    localdata.icon.forEach((img: string, idx: number) => {
      richMap[`img${idx}`] = {
        height: 24,
        width: 24,
        backgroundColor: { image: img },
        align: "center",
      };
    });
    localdata.text.forEach((text: string, idx: number) => {
      richMap[`text${idx}`] = {
        fontSize: 14,
        color: "#F5FAFF",
        align: "center",
        padding: [4, 0, 0, 0],
        fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
        text,
      };
    });
    richMap["txt2"] = {
      fontSize: 14,
      color: "#F5FAFF",
      align: "center",
      padding: [4, 0, 0, 0],
      fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
    };

    const option: echarts.EChartsOption = {
      color: colors,
      backgroundColor: "#0b141f",
      grid: { top: "15%", bottom: "18%" },
      legend: { top: "9%", show: false },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      xAxis: {
        type: "category",
        axisTick: { show: false },
        axisLine: { show: false, lineStyle: { color: "#707070" } },
        axisLabel: {
          interval: 0,
          hideOverlap: false,
          formatter(value: string, index: number) {
            return `{img${index}|}\n{text${index}|${localdata.text[index]}}\n{txt2|${value}}`;
          },
          rich: richMap,
        },
        data: localdata.time,
      },
      yAxis: [
        {
          name: "气温(°C)",
          type: "value",
          position: "left",
          splitNumber,
          min: calMin(localdata.tem_min) - 2,
          max: calMax(localdata.tem_max),
          interval:
            (calMax(localdata.tem_max) - calMin(localdata.tem_min)) /
            splitNumber,
          splitLine: { show: false },
          axisLine: { show: false },
          axisLabel: {
            formatter(value: number) {
              return `${parseInt(String(value), 10)}°C`;
            },
            color: "#F5FAFF",
            fontSize: 14,
            fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
          },
          axisTick: { show: false },
        },
        {
          name: "降水(mm)",
          type: "value",
          position: "right",
          min: 0,
          max: calMax(localdata.rain),
          splitNumber,
          interval:
            (calMax(localdata.rain) - calMin(localdata.rain)) / splitNumber,
          splitLine: { lineStyle: { type: "dashed", color: "#707070" } },
          axisLabel: {
            formatter: "{value}mm",
            color: "#F5FAFF",
            fontSize: 14,
            fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
          },
          axisLine: { show: false },
          axisTick: { show: false },
        },
      ],
      series: [
        {
          name: "最高温度",
          type: "line",
          symbol: "circle",
          symbolSize: 8,
          yAxisIndex: 0,
          data: localdata.tem_max,
          label: {
            show: true,
            position: "top",
            distance: 5,
            formatter: (v: any) => `${v.value}℃`,
            color: "#F5FAFF",
            fontSize: 18,
            fontWeight: 700,
            fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
          },
        },
        {
          name: "最低温度",
          type: "line",
          symbol: "circle",
          symbolSize: 8,
          yAxisIndex: 0,
          data: localdata.tem_min,
          label: {
            show: true,
            position: "top",
            distance: 5,
            formatter: (v: any) => `${v.value}℃`,
            color: "#F5FAFF",
            fontSize: 18,
            fontWeight: 700,
            fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
          },
        },
        {
          name: "降水",
          type: "bar",
          barWidth: "40%",
          yAxisIndex: 1,
          data: localdata.rain,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(52,158,255,0)" },
              { offset: 1, color: "#349EFF" },
            ]),
          },
          label: {
            show: true,
            position: "top",
            distance: 5,
            formatter: (v: any) => `${v.value}`,
          },
        },
      ],
    };

    myChart.setOption(option);
  }, [data]);

  return <div className={styles.chartContainer} ref={ref} />;
});

export default ComboChart;
