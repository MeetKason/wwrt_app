import React, { memo, useEffect } from "react";
import AMapLoader from "@amap/amap-jsapi-loader";
import styles from "./index.module.less";
import axios from "axios";
import { API_PATH } from "@/services";
import { sign } from "@/lib/sign";
import queryString from "query-string";

declare global {
  interface Window {
    _AMapSecurityConfig?: { securityJsCode?: string };
  }
}

window._AMapSecurityConfig = {
  securityJsCode: "d3002ae6d2289f97653e97f7d41e30de",
};

let map: any = null;

const Map: React.FC<{
  deviceId?: string;
  data: any;
  signKey: string;
}> = memo((props) => {
  const { deviceId, data, signKey } = props;

  useEffect(() => {
    if (!deviceId || !data?.link) return;
    let infoWindow: any = null;
    let start: any = null;
    let endList: any = null;
    let allPoints: any = null;
    let position: any = null;
    const markerList: any[] = [];
    let driving: any = null;

    function createInfoWindow(title: any, content: any) {
      const info = document.createElement("div");
      info.className = "custom-info input-card content-window-card";
      info.style.width = "350px";
      const top = document.createElement("div");
      const titleD = document.createElement("div");
      const closeX = document.createElement("img");
      top.className = "info-top";
      titleD.innerHTML = title;
      closeX.src = "https://webapi.amap.com/images/close2.gif";
      closeX.onclick = closeInfoWindow;
      top.appendChild(titleD);
      top.appendChild(closeX);
      info.appendChild(top);
      const middle = document.createElement("div");
      middle.className = "info-middle";
      middle.style.backgroundColor = "white";
      middle.innerHTML = content;
      info.appendChild(middle);
      const bottom = document.createElement("div");
      bottom.className = "info-bottom";
      bottom.style.position = "relative";
      bottom.style.top = "0px";
      bottom.style.margin = "0 auto";
      const sharp = document.createElement("img");
      sharp.src = "https://webapi.amap.com/images/sharp.png";
      bottom.appendChild(sharp);
      info.appendChild(bottom);
      return info;
    }

    function closeInfoWindow() {
      map?.clearInfoWindow();
    }

    const url = data.link.replace("__DEVICEID__", deviceId);
    const signVal = sign(signKey);
    let cancelled = false;

    axios
      .get(`${API_PATH}${url}?${queryString.stringify({ ...signVal })}`)
      .then((res: any) => {
        if (cancelled) return;
        const d = res?.data ?? res;
        if (d?.start && d?.endList) {
          start = d.start;
          endList = d.endList;
          allPoints = JSON.parse(JSON.stringify(d.endList));
          allPoints.push(d.start);
        }

        if (map || !start) return;

        AMapLoader.load({
          key: "2add100c4cf78d206837a7fb4f4109cc",
          version: "2.0",
        }).then((AMap) => {
          map = new AMap.Map("mapcontainer", {
            viewMode: "2D",
            center: start.position,
          });
          const center = new AMap.LngLat(start.position[0], start.position[1]);
          const bounds = new AMap.Bounds(
            new AMap.LngLat(
              center.getLng() - start.radius / 111320,
              center.getLat() - start.radius / 110540
            ),
            new AMap.LngLat(
              center.getLng() + start.radius / 111320,
              center.getLat() + start.radius / 110540
            )
          );
          map.setBounds(bounds);

          AMap.plugin("AMap.Driving", function () {
            driving = new AMap.Driving({
              map,
              hideMarkers: true,
              policy: 0,
              autoFitView: false,
            });
          });

          for (let i = 0; i < allPoints.length; i++) {
            const labelContent = `<div class='label'>${allPoints[i].name}</div>`;
            const marker = new AMap.Marker({
              position: new AMap.LngLat(
                allPoints[i].position[0],
                allPoints[i].position[1]
              ),
              title: allPoints[i].name,
              label: {
                direction: "top",
                content: labelContent,
              },
            });

            marker.on("click", function () {
              let tips = "";
              if (allPoints[i].showtips) {
                tips = allPoints[i].tips;
              }
              const title = `${allPoints[i].name}`;
              const content: string[] = [];
              content.push(
                `<img src=${allPoints[i].tips_img} style="height: 70px;width: 100px;">地址：${allPoints[i].tips_addr}`
              );
              content.push(tips);
              content.push("<div style='height: 30px;'></div>");
              infoWindow = new AMap.InfoWindow({
                isCustom: true,
                content: createInfoWindow(title, content.join("<br/>")),
                offset: new AMap.Pixel(16, -45),
              });
              infoWindow.open(map, marker.getPosition());
            });

            markerList.push(marker);
            if (allPoints[i].showtips) {
              position = marker.getPosition();
            }
          }
          map.add(markerList);

          for (let i = 0; i < endList.length; i++) {
            if (endList[i].showtraffic) {
              driving.search(
                new AMap.LngLat(start.position[0], start.position[1]),
                new AMap.LngLat(endList[i].position[0], endList[i].position[1]),
                function (_status: any, result: any) {
                  const route = result.routes[0];
                  const path = route.steps.reduce(function (acc: any, step: any) {
                    return acc.concat(step.path);
                  }, []);
                  const polyline = new AMap.Polyline({
                    path,
                    isOutline: true,
                    outlineColor: "#ffffff",
                    borderWeight: 2,
                    strokeColor: allPoints[i].linecolor,
                    strokeWeight: 5,
                    strokeOpacity: 0.9,
                    showDir: true,
                  });
                  polyline.setMap(map);
                  const time = Math.round(route.time / 60);
                  const distance = (route.distance / 1000).toFixed(2);
                  if (allPoints[i].showtips) {
                    const title = `${allPoints[i].name}`;
                    const content: string[] = [];
                    content.push(
                      `<img src=${allPoints[i].tips_img} style="height: 72px;width: 100px;">地址：${allPoints[i].tips_addr}`
                    );
                    content.push(allPoints[i].tips);
                    content.push(
                      `<div style='height: 30px;'>距离当前位置${distance}公里，驾车用时${time}分钟</div>`
                    );
                    infoWindow = new AMap.InfoWindow({
                      isCustom: true,
                      content: createInfoWindow(title, content.join("<br/>")),
                      offset: new AMap.Pixel(16, -45),
                    });
                    infoWindow.open(map, position);
                  }
                }
              );
            }
          }
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      map?.destroy?.();
      map = null;
    };
  }, [deviceId, data?.link, signKey]);

  return <div className={styles.mapContainer} id="mapcontainer" />;
});

export default Map;
