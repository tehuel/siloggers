import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { format } from "date-fns";
import { version as DEFAULT_APP_VERSION } from "../../../package.json";
import { useEscapeKey, useLocale, type Theme } from "./hooks.ts";
import { LOCALE_LABELS, SUPPORTED_LOCALES, commonT } from "./i18n.ts";
import { TIME_FRAMES, type TimeFrame } from "./timeframe.ts";

export type IconName =
  | "activity"
  | "hash"
  | "check2-circle"
  | "justify-left"
  | "slash-circle"
  | "plus-lg"
  | "search"
  | "x-lg"
  | "pencil"
  | "trash3"
  | "circle-half"
  | "download"
  | "upload"
  | "person-circle"
  | "box-arrow-right"
  | "grip-vertical"
  | "clipboard"
  | "chevron-right"
  | "grid-3x3-gap"
  | "bar-chart"
  | "graph-up"
  | "three-dots-vertical"
  | "cloud-check"
  | "cloud-arrow-up"
  | "cloud-slash"
  | "gear"
  | "geo-alt"
  | "share"
  | "people"
  | "globe";

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  activity: (
    <path
      fillRule="evenodd"
      d="M6 2a.5.5 0 0 1 .47.33L10 12.036l1.528-3.824A.5.5 0 0 1 12 8h3.5a.5.5 0 0 1 0 1h-3.15l-1.88 4.7a.5.5 0 0 1-.94 0L6 3.964 4.472 7.824A.5.5 0 0 1 4 8H.5a.5.5 0 0 1 0-1H3.65l1.88-4.7A.5.5 0 0 1 6 2"
    />
  ),
  hash: (
    <path d="M8.39 12.648a1 1 0 0 0-.015.18c0 .305.21.508.5.508.266 0 .492-.172.555-.477l.554-2.703h1.204c.421 0 .617-.234.617-.547 0-.312-.188-.53-.617-.53h-.985l.516-2.524h1.265c.43 0 .618-.227.618-.547 0-.313-.188-.524-.618-.524h-1.046l.476-2.304a1 1 0 0 0 .016-.164.51.51 0 0 0-.516-.516.54.54 0 0 0-.539.43l-.523 2.554H7.617l.477-2.304c.008-.04.015-.118.015-.164a.51.51 0 0 0-.523-.516.54.54 0 0 0-.531.43L6.53 5.484H5.414c-.43 0-.617.22-.617.532s.187.539.617.539h.906l-.515 2.523H4.609c-.421 0-.609.219-.609.531s.188.547.61.547h.976l-.516 2.492c-.008.04-.015.125-.015.18 0 .305.21.508.5.508.265 0 .492-.172.554-.477l.555-2.703h2.242zm-1-6.109h2.266l-.515 2.563H6.859l.532-2.563z" />
  ),
  "check2-circle": (
    <>
      <path d="M2.5 8a5.5 5.5 0 0 1 8.25-4.764.5.5 0 0 0 .5-.866A6.5 6.5 0 1 0 14.5 8a.5.5 0 0 0-1 0 5.5 5.5 0 1 1-11 0" />
      <path d="M15.354 3.354a.5.5 0 0 0-.708-.708L8 9.293 5.354 6.646a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0z" />
    </>
  ),
  "justify-left": (
    <path
      fillRule="evenodd"
      d="M2 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5"
    />
  ),
  "slash-circle": (
    <>
      <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
      <path d="M11.354 4.646a.5.5 0 0 0-.708 0l-6 6a.5.5 0 0 0 .708.708l6-6a.5.5 0 0 0 0-.708" />
    </>
  ),
  "plus-lg": (
    <path
      fillRule="evenodd"
      d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"
    />
  ),
  search: (
    <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0" />
  ),
  "x-lg": (
    <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
  ),
  pencil: (
    <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3-2.293-2.293L3.5 10.707 2.707 13.293 5.293 12.5z" />
  ),
  trash3: (
    <path d="M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5M11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H1.5a.5.5 0 0 0 0 1h.538l.853 10.66A2 2 0 0 0 4.885 16h6.23a2 2 0 0 0 1.994-1.84l.853-10.66h.538a.5.5 0 0 0 0-1zm1.958 1-.846 10.58a1 1 0 0 1-.997.92h-6.23a1 1 0 0 1-.997-.92L3.042 3.5zm-7.487 1a.5.5 0 0 1 .528.47l.5 8.5a.5.5 0 0 1-.998.06L5 5.03a.5.5 0 0 1 .47-.53Zm5.058 0a.5.5 0 0 1 .47.53l-.5 8.5a.5.5 0 1 1-.998-.06l.5-8.5a.5.5 0 0 1 .528-.47M8 4.5a.5.5 0 0 1 .5.5v8.5a.5.5 0 0 1-1 0V5a.5.5 0 0 1 .5-.5" />
  ),
  "circle-half": (
    <path d="M8 15A7 7 0 1 0 8 1zm0 1A8 8 0 1 1 8 0a8 8 0 0 1 0 16" />
  ),
  download: (
    <>
      <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5" />
      <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708z" />
    </>
  ),
  upload: (
    <>
      <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5" />
      <path d="M7.646 1.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 2.707V11.5a.5.5 0 0 1-1 0V2.707L5.354 4.854a.5.5 0 1 1-.708-.708z" />
    </>
  ),
  "person-circle": (
    <>
      <path d="M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0" />
      <path
        fillRule="evenodd"
        d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m8-7a7 7 0 0 0-5.468 11.37C3.242 11.226 4.805 10 8 10s4.757 1.225 5.468 2.37A7 7 0 0 0 8 1"
      />
    </>
  ),
  "box-arrow-right": (
    <>
      <path
        fillRule="evenodd"
        d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0z"
      />
      <path
        fillRule="evenodd"
        d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708z"
      />
    </>
  ),
  "grip-vertical": (
    <path d="M7 2a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0M7 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0M7 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m-3 3a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m-3 3a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0" />
  ),
  clipboard: (
    <>
      <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1z" />
      <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0z" />
    </>
  ),
  "chevron-right": (
    <path
      fillRule="evenodd"
      d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708"
    />
  ),
  "grid-3x3-gap": (
    <path d="M4 2v2H2V2zm1 12v-2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V7a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m5 10v-2a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V7a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V2a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1M9 2v2H7V2zm5 0v2h-2V2zM4 7v2H2V7zm5 0v2H7V7zm5 0h-2v2h2zM4 12v2H2v-2zm5 0v2H7v-2zm5 0v2h-2v-2zM12 1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zm-1 6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1zm1 4a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1z" />
  ),
  "bar-chart": (
    <path d="M4 11H2v3h2zm5-4H7v7h2zm5-5v12h-2V2zm-2-1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM6 7a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zm-5 4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1z" />
  ),
  "graph-up": (
    <path
      fillRule="evenodd"
      d="M0 0h1v15h15v1H0zm14.817 3.113a.5.5 0 0 1 .07.704l-4.5 5.5a.5.5 0 0 1-.74.037L7.06 6.767l-3.656 5.027a.5.5 0 0 1-.808-.588l4-5.5a.5.5 0 0 1 .758-.06l2.609 2.61 4.15-5.073a.5.5 0 0 1 .704-.07"
    />
  ),
  "three-dots-vertical": (
    <path d="M9.5 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0" />
  ),
  "cloud-check": (
    <>
      <path
        fillRule="evenodd"
        d="M10.354 6.146a.5.5 0 0 1 0 .708l-3 3a.5.5 0 0 1-.708 0l-1.5-1.5a.5.5 0 1 1 .708-.708L7 8.793l2.646-2.647a.5.5 0 0 1 .708 0"
      />
      <path d="M4.406 3.342A5.53 5.53 0 0 1 8 2c2.69 0 4.923 2 5.166 4.579C14.758 6.804 16 8.137 16 9.773 16 11.569 14.502 13 12.687 13H3.781C1.708 13 0 11.366 0 9.318c0-1.763 1.266-3.223 2.942-3.593.143-.863.698-1.723 1.464-2.383m.653.757c-.757.653-1.153 1.44-1.153 2.056v.448l-.445.049C2.064 6.805 1 7.952 1 9.318 1 10.785 2.23 12 3.781 12h8.906C13.98 12 15 10.988 15 9.773c0-1.216-1.02-2.228-2.313-2.228h-.5v-.5C12.188 4.825 10.328 3 8 3a4.53 4.53 0 0 0-2.941 1.1z" />
    </>
  ),
  "cloud-arrow-up": (
    <>
      <path
        fillRule="evenodd"
        d="M7.646 5.146a.5.5 0 0 1 .708 0l2 2a.5.5 0 0 1-.708.708L8.5 6.707V10.5a.5.5 0 0 1-1 0V6.707L6.354 7.854a.5.5 0 1 1-.708-.708z"
      />
      <path d="M4.406 3.342A5.53 5.53 0 0 1 8 2c2.69 0 4.923 2 5.166 4.579C14.758 6.804 16 8.137 16 9.773 16 11.569 14.502 13 12.687 13H3.781C1.708 13 0 11.366 0 9.318c0-1.763 1.266-3.223 2.942-3.593.143-.863.698-1.723 1.464-2.383m.653.757c-.757.653-1.153 1.44-1.153 2.056v.448l-.445.049C2.064 6.805 1 7.952 1 9.318 1 10.785 2.23 12 3.781 12h8.906C13.98 12 15 10.988 15 9.773c0-1.216-1.02-2.228-2.313-2.228h-.5v-.5C12.188 4.825 10.328 3 8 3a4.53 4.53 0 0 0-2.941 1.1z" />
    </>
  ),
  "cloud-slash": (
    <>
      <path
        fillRule="evenodd"
        d="M3.112 5.112a3 3 0 0 0-.17.613C1.266 6.095 0 7.555 0 9.318 0 11.366 1.708 13 3.781 13H11l-1-1H3.781C2.231 12 1 10.785 1 9.318c0-1.365 1.064-2.513 2.46-2.666l.446-.05v-.447c0-.075.006-.152.018-.231zm2.55-1.45-.725-.725A5.5 5.5 0 0 1 8 2c2.69 0 4.923 2 5.166 4.579C14.758 6.804 16 8.137 16 9.773a3.2 3.2 0 0 1-1.516 2.711l-.733-.733C14.498 11.378 15 10.626 15 9.773c0-1.216-1.02-2.228-2.313-2.228h-.5v-.5C12.188 4.825 10.328 3 8 3c-.875 0-1.678.26-2.339.661z"
      />
      <path d="m13.646 14.354-12-12 .708-.708 12 12z" />
    </>
  ),
  gear: (
    <>
      <path d="M8 4.754a3.246 3.246 0 1 0 0 6.492 3.246 3.246 0 0 0 0-6.492M5.754 8a2.246 2.246 0 1 1 4.492 0 2.246 2.246 0 0 1-4.492 0" />
      <path d="M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 0 1-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 0 1-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 0 1 .52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 0 1 1.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 0 1 1.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 0 1 .52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 0 1-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 0 1-1.255-.52zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 0 0 2.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 0 0 1.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 0 0-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 0 0-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 0 0-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 0 0 1.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 0 0 3.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 0 0 2.692-1.115z" />
    </>
  ),
  "geo-alt": (
    <path d="M12.166 8.94c-.524 1.062-1.234 2.12-1.96 3.07A32 32 0 0 1 8 14.58a32 32 0 0 1-2.206-2.57c-.726-.95-1.436-2.008-1.96-3.07C3.304 7.867 3 6.862 3 6a5 5 0 0 1 10 0c0 .862-.305 1.867-.834 2.94M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6m0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8" />
  ),
  share: (
    <path d="M13.5 1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3M11 2.5a2.5 2.5 0 1 1 .603 1.628l-6.718 3.12a2.5 2.5 0 0 1 0 1.504l6.718 3.12a2.5 2.5 0 1 1-.488.876l-6.718-3.12a2.5 2.5 0 1 1 0-3.256l6.718-3.12A2.5 2.5 0 0 1 11 2.5m-8.5 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3m11 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3" />
  ),
  people: (
    <path d="M15 14s1 0 1-1-1-4-5-4-5 3-5 4 1 1 1 1zm-7.978-1L7 12.996c.001-.264.167-1.03.76-1.72C8.312 10.629 9.282 10 11 10c1.717 0 2.687.63 3.24 1.276.593.69.758 1.457.76 1.72l-.008.002-.014.002zM11 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4m3-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0M6.936 9.28a6 6 0 0 0-1.23-.247A7 7 0 0 0 5 9c-4 0-5 3-5 4q0 1 1 1h4.216A2.24 2.24 0 0 1 5 13c0-1.01.377-2.042 1.09-2.904.243-.294.526-.569.846-.816M4.92 10A5.5 5.5 0 0 0 4 13H1c0-.26.164-1.03.76-1.724.545-.636 1.492-1.256 3.16-1.275ZM1.5 5.5a3 3 0 1 1 6 0 3 3 0 0 1-6 0m3-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4" />
  ),
  globe: (
    <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m7.5-6.923c-.67.204-1.335.82-1.887 1.855A8 8 0 0 0 5.145 4H7.5zM4.09 4a9.3 9.3 0 0 1 .64-1.539 7 7 0 0 1 .597-.933A7.03 7.03 0 0 0 2.255 4zm-.582 3.5c.03-.877.138-1.718.312-2.5H1.674a7 7 0 0 0-.656 2.5zM4.847 5a12.5 12.5 0 0 0-.338 2.5H7.5V5zM8.5 5v2.5h2.99a12.5 12.5 0 0 0-.337-2.5zM4.51 8.5a12.5 12.5 0 0 0 .337 2.5H7.5V8.5zm3.99 0V11h2.653c.187-.765.306-1.608.338-2.5zM5.145 12q.208.58.468 1.068c.552 1.035 1.218 1.65 1.887 1.855V12zm.182 2.472a7 7 0 0 1-.597-.933A9.3 9.3 0 0 1 4.09 12H2.255a7 7 0 0 0 3.072 2.472M3.82 11a13.7 13.7 0 0 1-.312-2.5h-2.49c.062.89.291 1.733.656 2.5zm6.853 3.472A7 7 0 0 0 13.745 12H11.91a9.3 9.3 0 0 1-.64 1.539 7 7 0 0 1-.597.933M8.5 12v2.923c.67-.204 1.335-.82 1.887-1.855q.26-.487.468-1.068zm3.68-1h2.146c.365-.767.594-1.61.656-2.5h-2.49a13.7 13.7 0 0 1-.312 2.5m2.802-3.5a7 7 0 0 0-.656-2.5H12.18c.174.782.282 1.623.312 2.5zM11.27 2.461c.247.464.462.98.64 1.539h1.835a7 7 0 0 0-3.072-2.472c.218.284.418.598.597.933M10.855 4a8 8 0 0 0-.468-1.068C9.835 1.897 9.17 1.282 8.5 1.077V4z" />
  ),
};

export function Icon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const iconName = name as IconName;
  const content = ICON_PATHS[iconName] ?? ICON_PATHS.activity;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      fill="currentColor"
      className={`bi bi-${iconName} ${className ?? ""}`.trim()}
      viewBox="0 0 16 16"
      aria-hidden={true}
      style={{ verticalAlign: "-0.125em" }}
    >
      {content}
    </svg>
  );
}

export function InlineCodeText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={i} className="font-monospace text-reset">
            {part.slice(1, -1)}
          </code>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export interface AuthGateProps {
  appName: string;
  authChecked: boolean;
  onRetry: () => void;
}

export function AuthGate({ appName, authChecked, onRetry }: AuthGateProps) {
  return (
    <main className="container py-5 flex-grow-1 d-flex align-items-center justify-content-center">
      <div
        className="card border-0 bg-body rounded-3 p-4"
        style={{ maxWidth: "24rem", width: "100%" }}
      >
        <div className="d-flex align-items-center gap-2 mb-2">
          <img src="/public/icon.svg" alt="" width={28} height={28} className="rounded-2" />
          <h1 className="h5 mb-0">{appName}</h1>
        </div>
        {authChecked ? (
          <>
            <h2 className="h6 text-body-secondary mb-2">{commonT("authRequiredTitle")}</h2>
            <p className="small text-body-secondary mb-3">{commonT("authRequiredBody")}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onRetry}
            >
              {commonT("retryAuth")}
            </button>
          </>
        ) : (
          <p className="small text-body-secondary mb-0">{commonT("syncing")}</p>
        )}
      </div>
    </main>
  );
}

export interface NavbarProps {
  appName: string;
  brandHref?: string;
  settingsHref?: string;
  isOnline: boolean;
  isSyncing: boolean;
  unsyncedCount: number;
  onTriggerSync: () => void;
  children?: React.ReactNode;
}

function getSyncLabel(
  isOnline: boolean,
  isSyncing: boolean,
  unsyncedCount: number
): string {
  if (isSyncing) return commonT("syncing");
  if (!isOnline) return commonT("offline", unsyncedCount);
  if (unsyncedCount > 0) return commonT("unsynced", unsyncedCount);
  return commonT("synced");
}

function SyncIcon({
  isOnline,
  isSyncing,
  unsyncedCount,
}: {
  isOnline: boolean;
  isSyncing: boolean;
  unsyncedCount: number;
}) {
  if (isSyncing) {
    return (
      <span
        className="spinner-border spinner-border-sm"
        role="status"
        aria-hidden="true"
      />
    );
  }
  if (!isOnline) return <Icon name="cloud-slash" />;
  if (unsyncedCount > 0) return <Icon name="cloud-arrow-up" />;
  return <Icon name="cloud-check" />;
}

export function Navbar({
  appName,
  brandHref = "#/",
  settingsHref = "#/settings",
  isOnline,
  isSyncing,
  unsyncedCount,
  onTriggerSync,
  children,
}: NavbarProps) {
  const showSync = isSyncing || !isOnline || unsyncedCount > 0;
  const syncLabel = getSyncLabel(isOnline, isSyncing, unsyncedCount);

  return (
    <nav className="navbar navbar-expand bg-body border-0 app-navbar">
      <div className="container">
        <a
          href={brandHref}
          className="navbar-brand fw-semibold d-flex align-items-center gap-2 text-decoration-none"
          aria-label={appName}
        >
          <img src="/public/icon.svg" alt="" width={24} height={24} className="rounded-2" />
          <span className="d-none d-sm-inline">{appName}</span>
        </a>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-sm btn-link text-decoration-none text-body-secondary d-inline-flex align-items-center gap-1 text-nowrap px-2"
            title={`${syncLabel} · ${commonT("syncNow")}`}
            aria-label={syncLabel}
            aria-hidden={!showSync}
            tabIndex={showSync ? 0 : -1}
            style={{
              opacity: showSync ? 1 : 0,
              visibility: showSync ? "visible" : "hidden",
              pointerEvents: showSync ? "auto" : "none",
              transition: "opacity 0.25s ease, visibility 0.25s ease",
            }}
            onClick={() => {
              if (showSync) onTriggerSync();
            }}
          >
            <SyncIcon
              isOnline={isOnline}
              isSyncing={isSyncing}
              unsyncedCount={unsyncedCount}
            />
            {!isSyncing && unsyncedCount > 0 && <span>{unsyncedCount}</span>}
          </button>

          {children}

          <a
            href={settingsHref}
            className="btn btn-sm btn-link text-decoration-none text-body-secondary d-inline-flex align-items-center px-2"
            title={commonT("settings")}
            aria-label={commonT("settings")}
          >
            <Icon name="gear" />
          </a>
        </div>
      </div>
    </nav>
  );
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  size?: "sm";
  titleClassName?: string;
  disableClose?: boolean;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  size,
  titleClassName = "modal-title h5",
  disableClose = false,
  children,
}: ModalProps) {
  const titleId = useId();
  useEscapeKey(open && !disableClose, onClose);

  if (!open) return null;

  const dialogSizeClass = size ? `modal-${size}` : "";

  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => {
          if (!disableClose) onClose();
        }}
      />
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget && !disableClose) onClose();
        }}
      >
        <div className={`modal-dialog modal-dialog-centered ${dialogSizeClass}`.trim()}>
          <div className="modal-content border-0">
            <div className="modal-header border-0 pb-0">
              <h2 className={titleClassName} id={titleId}>
                {title}
              </h2>
              <button
                type="button"
                className="btn-close"
                aria-label={commonT("close")}
                disabled={disableClose}
                onClick={onClose}
              />
            </div>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}

export interface ModalSubmitButtonProps {
  label: string;
  submitting: boolean;
  disabled?: boolean;
  variant?: "primary" | "danger";
  size?: "sm";
  type?: "submit" | "button";
  buttonRef?: React.Ref<HTMLButtonElement>;
  onClick?: () => void;
}

export function ModalSubmitButton({
  label,
  submitting,
  disabled = false,
  variant = "primary",
  size,
  type = "submit",
  buttonRef,
  onClick,
}: ModalSubmitButtonProps) {
  const sizeClass = size ? `btn-${size}` : "";
  return (
    <button
      ref={buttonRef}
      type={type}
      className={`btn btn-${variant} ${sizeClass} d-flex align-items-center gap-2`.trim()}
      disabled={submitting || disabled}
      onClick={onClick}
    >
      {submitting && (
        <span
          className="spinner-border spinner-border-sm"
          role="status"
          aria-hidden="true"
        />
      )}
      <span>{label}</span>
    </button>
  );
}

export interface ConfirmModalProps {
  open: boolean;
  question: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export function ConfirmModal({
  open,
  question,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => confirmBtnRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={commonT("confirmTitle")}
      titleClassName="modal-title h6"
      size="sm"
      disableClose={submitting}
    >
      <div className="modal-body py-3">
        <p className="mb-0">{question}</p>
      </div>

      <div className="modal-footer border-0 pt-0">
        <button
          type="button"
          className="btn btn-link text-secondary text-decoration-none btn-sm"
          disabled={submitting}
          onClick={onClose}
        >
          {commonT("cancel")}
        </button>
        <ModalSubmitButton
          label={commonT("deleteAction")}
          submitting={submitting}
          variant="danger"
          size="sm"
          type="button"
          buttonRef={confirmBtnRef}
          onClick={() => void handleConfirm()}
        />
      </div>
    </Modal>
  );
}

export function useToast(durationMs = 3000) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setMessage(null);
  }, []);

  const showToast = useCallback(
    (nextMessage: string) => {
      setMessage(nextMessage);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setMessage(null);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { message, showToast, dismissToast };
}

export interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null;

  return (
    <div
      className="toast-container position-fixed bottom-0 end-0 p-3"
      style={{ zIndex: 1080 }}
    >
      <div className="toast show align-items-center text-bg-success border-0" role="status">
        <div className="d-flex">
          <div className="toast-body">{message}</div>
          <button
            type="button"
            className="btn-close btn-close-white me-2 m-auto"
            aria-label={commonT("close")}
            onClick={onDismiss}
          />
        </div>
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  actionHref?: string;
  actionLabel?: string;
  actionIcon?: IconName;
}

export function EmptyState({
  title,
  description,
  action,
  actionHref,
  actionLabel,
  actionIcon,
}: EmptyStateProps) {
  const resolvedAction =
    action ??
    (actionHref && actionLabel ? (
      <a
        href={actionHref}
        className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
      >
        {actionIcon && <Icon name={actionIcon} />}
        <span>{actionLabel}</span>
      </a>
    ) : null);

  return (
    <div className="card border-0 bg-body rounded-3 p-4 text-center">
      {title && (
        <h2
          className={`h6 text-body-secondary ${
            description || resolvedAction ? "mb-1" : "mb-0"
          }`}
        >
          {title}
        </h2>
      )}
      {description && (
        <p
          className={`small text-body-tertiary ${
            resolvedAction ? "mb-3" : "mb-0"
          }`}
        >
          {description}
        </p>
      )}
      {resolvedAction && <div>{resolvedAction}</div>}
    </div>
  );
}

export interface PageHeaderProps {
  title: string;
  actionHref?: string;
  actionLabel?: string;
  actionIcon?: IconName;
}

export function PageHeader({
  title,
  actionHref,
  actionLabel,
  actionIcon,
}: PageHeaderProps) {
  return (
    <div className="d-flex justify-content-between align-items-center mb-3">
      <h1 className="h4 mb-0 fw-semibold">{title}</h1>
      {actionHref && actionLabel && (
        <a
          href={actionHref}
          className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
        >
          {actionIcon && <Icon name={actionIcon} />}
          <span>{actionLabel}</span>
        </a>
      )}
    </div>
  );
}

export interface ResourceBreadcrumbProps {
  name: string;
  href: string;
  color?: string | null;
  parent?: {
    label: string;
    href: string;
  };
  section: string;
}

export function ResourceBreadcrumb({
  name,
  href,
  color,
  parent,
  section,
}: ResourceBreadcrumbProps) {
  return (
    <nav aria-label="breadcrumb" className="mb-3">
      <div className="d-flex align-items-center gap-2 min-w-0 flex-wrap">
        <a
          href={href}
          className="d-inline-flex align-items-center gap-2 min-w-0 text-body text-decoration-none"
        >
          <ColorDot color={color} size="0.875rem" />
          <span className="h4 mb-0 fw-semibold text-truncate">{name}</span>
        </a>
        {parent && (
          <>
            <Icon
              name="chevron-right"
              className="text-body-tertiary small flex-shrink-0"
            />
            <a
              href={parent.href}
              className="h4 mb-0 fw-normal text-body-secondary text-decoration-none"
            >
              {parent.label}
            </a>
          </>
        )}
        <Icon
          name="chevron-right"
          className="text-body-tertiary small flex-shrink-0"
        />
        <h1 className="h4 mb-0 fw-normal text-body-secondary">{section}</h1>
      </div>
    </nav>
  );
}

export interface ResourceActionsProps {
  integrationsHref: string;
  editHref: string;
  onDelete: () => void;
  integrationsLabel?: string;
  editLabel?: string;
  deleteLabel?: string;
}

export function ResourceActions({
  integrationsHref,
  editHref,
  onDelete,
  integrationsLabel = commonT("integrations"),
  editLabel = commonT("editAction"),
  deleteLabel = commonT("deleteAction"),
}: ResourceActionsProps) {
  return (
    <div className="d-inline-flex align-items-center gap-1 gap-sm-2 flex-shrink-0">
      <a
        href={integrationsHref}
        className="btn btn-link btn-sm text-body-secondary text-decoration-none px-2 d-flex align-items-center gap-1"
        title={integrationsLabel}
        aria-label={integrationsLabel}
      >
        <Icon name="share" />
        <span className="d-none d-sm-inline">{integrationsLabel}</span>
      </a>
      <a
        href={editHref}
        className="btn btn-link btn-sm text-body-secondary text-decoration-none px-2 d-flex align-items-center gap-1"
        title={editLabel}
        aria-label={editLabel}
      >
        <Icon name="pencil" />
        <span className="d-none d-sm-inline">{editLabel}</span>
      </a>
      <button
        type="button"
        className="btn btn-link btn-sm text-danger text-decoration-none px-2 d-flex align-items-center gap-1"
        title={deleteLabel}
        aria-label={deleteLabel}
        onClick={onDelete}
      >
        <Icon name="trash3" />
        <span className="d-none d-sm-inline">{deleteLabel}</span>
      </button>
    </div>
  );
}

export interface FormActionsProps {
  cancelHref?: string;
  submitLabel: string;
  disabled?: boolean;
  submitting?: boolean;
  cancelLabel?: string;
}

export function FormActions({
  cancelHref,
  submitLabel,
  disabled = false,
  submitting = false,
  cancelLabel = commonT("cancel"),
}: FormActionsProps) {
  return (
    <div className="d-flex justify-content-end align-items-center gap-2">
      {cancelHref && (
        <a
          href={cancelHref}
          className="btn btn-link text-secondary text-decoration-none"
        >
          {cancelLabel}
        </a>
      )}
      <button
        type="submit"
        className="btn btn-primary d-inline-flex align-items-center gap-2"
        disabled={disabled || submitting}
      >
        {submitting && (
          <span
            className="spinner-border spinner-border-sm"
            role="status"
            aria-hidden="true"
          />
        )}
        <span>{submitLabel}</span>
      </button>
    </div>
  );
}

export interface IntegrationLinkUrl {
  format?: string;
  url: string;
  copyLabel: string;
}

export interface IntegrationLinkItem {
  id: string;
  label: string;
  urls: readonly IntegrationLinkUrl[];
  summary?: string;
  synced?: number;
}

export interface IntegrationSectionProps {
  title: string;
  description: string;
  createHref: string;
  createLabel: string;
  emptyText: string;
  deleteLabel: string;
  confirmDelete: (label: string) => string;
  deletedToast: string;
  items: readonly IntegrationLinkItem[];
  onDelete: (id: string) => Promise<void>;
  onToast: (message: string) => void;
}

export function IntegrationSection({
  title,
  description,
  createHref,
  createLabel,
  emptyText,
  deleteLabel,
  confirmDelete,
  deletedToast,
  items,
  onDelete,
  onToast,
}: IntegrationSectionProps) {
  const [deleteTarget, setDeleteTarget] = useState<IntegrationLinkItem | null>(
    null
  );

  const handleCopy = async (url: string) => {
    if (!navigator.clipboard?.writeText) return;
    await navigator.clipboard.writeText(url);
    onToast(commonT("linkCopied"));
  };

  return (
    <div className="mb-4">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <h2 className="h6 mb-0 fw-medium text-body-secondary">{title}</h2>
        <a
          href={createHref}
          className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
        >
          <Icon name="plus-lg" />
          <span>{createLabel}</span>
        </a>
      </div>

      <p className="text-body-secondary small mb-3">{description}</p>

      {items.length === 0 ? (
        <EmptyState description={emptyText} />
      ) : (
        <div className="list-group list-group-flush rounded-3 overflow-hidden">
          {items.map((item) => (
            <div
              key={item.id}
              className="list-group-item border-0 p-3 d-flex flex-wrap justify-content-between align-items-center gap-2 gap-sm-3"
            >
              <div className="d-flex align-items-baseline gap-2 min-w-0 flex-wrap">
                <span className="fw-medium text-truncate">{item.label}</span>
                {item.summary && (
                  <span className="text-body-secondary small text-nowrap">
                    {item.summary}
                  </span>
                )}
                {item.synced === 0 && (
                  <span className="text-warning-emphasis small text-nowrap">
                    {commonT("pendingSync")}
                  </span>
                )}
              </div>

              <div className="d-flex align-items-center gap-2 flex-shrink-0 ms-auto">
                {item.urls.map((link) => (
                  <button
                    key={link.url}
                    type="button"
                    className={
                      link.format
                        ? "btn btn-link btn-sm text-body-secondary text-decoration-none px-1 py-1 lh-1 d-inline-flex align-items-center gap-1"
                        : "btn btn-link btn-sm text-body-secondary text-decoration-none p-1 lh-1"
                    }
                    title={link.copyLabel}
                    aria-label={link.copyLabel}
                    onClick={() => void handleCopy(link.url)}
                  >
                    <Icon name="clipboard" />
                    {link.format && <span>{link.format}</span>}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-link btn-sm link-danger text-decoration-none p-1 lh-1"
                  title={deleteLabel}
                  aria-label={deleteLabel}
                  onClick={() => setDeleteTarget(item)}
                >
                  <Icon name="trash3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        question={deleteTarget ? confirmDelete(deleteTarget.label) : ""}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDelete(deleteTarget.id);
          onToast(deletedToast);
        }}
      />
    </div>
  );
}

export interface MemberListItem {
  id: string;
  member_id: string;
  synced?: number;
}

export interface MembersSectionProps {
  description: string;
  owner?: string;
  members: readonly MemberListItem[];
  onAdd: (username: string) => Promise<void>;
  onRemove: (memberId: string) => Promise<void>;
  onToast: (message: string) => void;
}

export function MembersSection({
  description,
  owner,
  members,
  onAdd,
  onRemove,
  onToast,
}: MembersSectionProps) {
  const [username, setUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<MemberListItem | null>(null);

  // Deduplicate active members by member_id in case of concurrent offline adds
  const uniqueMembers: MemberListItem[] = [];
  const seen = new Set<string>();
  for (const m of members) {
    if (!seen.has(m.member_id)) {
      seen.add(m.member_id);
      uniqueMembers.push(m);
    }
  }

  const trimmed = username.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed || submitting) return;
    if (trimmed === owner || seen.has(trimmed)) {
      setError(commonT("memberAlreadyAdded"));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onAdd(trimmed);
      setUsername("");
      onToast(commonT("memberAddedToast"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mb-4">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <h2 className="h6 mb-0 fw-medium text-body-secondary">
          {commonT("sharedWith")}
        </h2>
      </div>

      <p className="text-body-secondary small mb-3">{description}</p>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="d-flex gap-2 mb-3"
      >
        <input
          type="text"
          className="form-control form-control-sm"
          placeholder={commonT("memberPlaceholder")}
          aria-label={commonT("memberPlaceholder")}
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            if (error) setError(null);
          }}
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1 flex-shrink-0"
          disabled={submitting || !trimmed}
        >
          <Icon name="plus-lg" />
          <span>{commonT("addMember")}</span>
        </button>
      </form>

      {error && <p className="text-danger small mb-3">{error}</p>}

      {uniqueMembers.length === 0 ? (
        <EmptyState description={commonT("noMembers")} />
      ) : (
        <div className="list-group list-group-flush rounded-3 overflow-hidden">
          {owner && (
            <div className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3">
              <span className="d-inline-flex align-items-center gap-2 min-w-0">
                <Icon
                  name="person-circle"
                  className="text-body-secondary flex-shrink-0"
                />
                <span className="fw-medium text-truncate">{owner}</span>
              </span>
              <span className="small text-body-secondary flex-shrink-0">
                {commonT("ownerLabel")}
              </span>
            </div>
          )}
          {uniqueMembers.map((member) => (
            <div
              key={member.id}
              className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3"
            >
              <div className="min-w-0 flex-grow-1">
                <div className="d-inline-flex align-items-center gap-2 mw-100">
                  <Icon
                    name="person-circle"
                    className="text-body-secondary flex-shrink-0"
                  />
                  <span className="fw-medium text-truncate">
                    {member.member_id}
                  </span>
                </div>
                {member.synced === 0 && (
                  <div className="text-warning-emphasis small">
                    {commonT("pendingSync")}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-link btn-sm link-danger text-decoration-none p-1 lh-1 flex-shrink-0"
                title={commonT("removeMember")}
                aria-label={commonT("removeMember")}
                onClick={() => setRemoveTarget(member)}
              >
                <Icon name="trash3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={removeTarget !== null}
        question={
          removeTarget ? commonT("confirmRemoveMember", removeTarget.member_id) : ""
        }
        onClose={() => setRemoveTarget(null)}
        onConfirm={async () => {
          if (!removeTarget) return;
          await onRemove(removeTarget.member_id);
          onToast(commonT("memberRemovedToast"));
        }}
      />
    </div>
  );
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  ariaLabel: string;
  countLabel?: string;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  ariaLabel,
  countLabel,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    if (!countLabel) return null;
    return (
      <p className="text-body-secondary small mt-2 mb-0 text-end">
        {countLabel}
      </p>
    );
  }

  const centerText = countLabel
    ? `${commonT("pageOf", currentPage, totalPages)} · ${countLabel}`
    : commonT("pageOf", currentPage, totalPages);

  return (
    <nav
      aria-label={ariaLabel}
      className="mt-3 d-flex align-items-center justify-content-end gap-3"
    >
      <span className="text-body-secondary small">{centerText}</span>
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${currentPage <= 1 ? "disabled" : ""}`}>
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          >
            {commonT("prevPage")}
          </button>
        </li>
        <li
          className={`page-item ${currentPage >= totalPages ? "disabled" : ""}`}
        >
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          >
            {commonT("nextPage")}
          </button>
        </li>
      </ul>
    </nav>
  );
}

export type ColorLabelKey =
  | "colorRed"
  | "colorOrange"
  | "colorYellow"
  | "colorGreen"
  | "colorCyan"
  | "colorBlue"
  | "colorPurple"
  | "colorPink";

export interface ColorOption {
  value: string;
  labelKey: ColorLabelKey;
}

export const COLOR_PALETTE: readonly ColorOption[] = [
  { value: "#dc3545", labelKey: "colorRed" },
  { value: "#fd7e14", labelKey: "colorOrange" },
  { value: "#ffc107", labelKey: "colorYellow" },
  { value: "#198754", labelKey: "colorGreen" },
  { value: "#0dcaf0", labelKey: "colorCyan" },
  { value: "#0d6efd", labelKey: "colorBlue" },
  { value: "#6f42c1", labelKey: "colorPurple" },
  { value: "#d63384", labelKey: "colorPink" },
];

export interface ColorDotProps {
  color?: string | null;
  size?: string;
}

export function ColorDot({ color, size = "0.625rem" }: ColorDotProps) {
  if (!color) return null;
  return (
    <span
      className="rounded-circle flex-shrink-0 d-inline-block"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
      }}
    />
  );
}

export interface OptionGroupItem<T extends string> {
  value: T;
  content: React.ReactNode;
  title?: string;
  ariaLabel?: string;
}

export interface OptionGroupProps<T extends string> {
  label: string;
  value: T;
  options: readonly OptionGroupItem<T>[];
  onChange: (value: T) => void;
}

export function OptionGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: OptionGroupProps<T>) {
  return (
    <div className="mb-3">
      <label className="form-label small fw-medium d-block">{label}</label>
      <div className="overflow-x-auto">
        <div
          className="btn-group align-top"
          style={{ minWidth: "100%" }}
          role="group"
          aria-label={label}
        >
          {options.map((opt) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`btn ${active ? "btn-secondary" : "btn-outline-secondary"} d-flex align-items-center justify-content-center gap-2 px-2 py-2 text-nowrap`}
                aria-pressed={active}
                title={opt.title}
                aria-label={opt.ariaLabel}
                onClick={() => onChange(opt.value)}
              >
                {opt.content}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface ColorPickerProps {
  value: string | null;
  onChange: (color: string | null) => void;
  name?: string;
  label?: string;
}

export function ColorPicker({
  value,
  onChange,
  label = commonT("colorLabel"),
}: ColorPickerProps) {
  const options: OptionGroupItem<string>[] = [
    {
      value: "",
      title: commonT("colorNone"),
      ariaLabel: commonT("colorNone"),
      content: <Icon name="slash-circle" />,
    },
    ...COLOR_PALETTE.map((c) => {
      const colorName = commonT(c.labelKey);
      return {
        value: c.value,
        title: colorName,
        ariaLabel: colorName,
        content: (
          <span
            className="rounded-circle d-inline-block"
            style={{
              width: "1rem",
              height: "1rem",
              backgroundColor: c.value,
            }}
          />
        ),
      };
    }),
  ];

  return (
    <OptionGroup
      label={label}
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange(next || null)}
    />
  );
}

const REPOSITORY_URL = "https://github.com/tehuel/siloggers";

export interface SettingsPageProps {
  appName: string;
  version?: string;
  user: string;
  isOnline: boolean;
  isSyncing: boolean;
  unsyncedCount: number;
  theme: Theme;
  exportPrefix: string;
  onTriggerSync: () => void;
  onChangeTheme: (theme: Theme) => void;
  onExport: () => Promise<unknown>;
  onLogout: () => void;
  dataActions?: React.ReactNode;
}

export function SettingsPage({
  appName,
  version = DEFAULT_APP_VERSION,
  user,
  isOnline,
  isSyncing,
  unsyncedCount,
  theme,
  exportPrefix,
  onTriggerSync,
  onChangeTheme,
  onExport,
  onLogout,
  dataActions,
}: SettingsPageProps) {
  const themeIdPrefix = useId();
  const localeIdPrefix = useId();
  const { locale, setLocale } = useLocale();
  const syncLabel = getSyncLabel(isOnline, isSyncing, unsyncedCount);

  const handleExport = async () => {
    const data = await onExport();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exportPrefix}-export-${format(new Date(), "yyyy-MM-dd")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section>
      <div className="d-flex flex-column gap-4">
        <div>
          <h2 className="small fw-medium text-body-secondary mb-2">
            {commonT("appearanceSection")}
          </h2>
          <div className="card border-0 bg-body rounded-3">
            <div className="list-group list-group-flush rounded-3 overflow-hidden">
              <div className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3">
                <span className="d-inline-flex align-items-center gap-2">
                  <Icon name="circle-half" className="text-body-secondary" />
                  <span>{commonT("themeLabel")}</span>
                </span>
                <div
                  className="btn-group btn-group-sm"
                  role="group"
                  aria-label={commonT("themeLabel")}
                >
                  <input
                    type="radio"
                    className="btn-check"
                    name={`${themeIdPrefix}-theme`}
                    id={`${themeIdPrefix}-system`}
                    checked={theme === "system"}
                    onChange={() => onChangeTheme("system")}
                  />
                  <label
                    className="btn btn-outline-secondary"
                    htmlFor={`${themeIdPrefix}-system`}
                  >
                    {commonT("themeSystem")}
                  </label>
                  <input
                    type="radio"
                    className="btn-check"
                    name={`${themeIdPrefix}-theme`}
                    id={`${themeIdPrefix}-light`}
                    checked={theme === "light"}
                    onChange={() => onChangeTheme("light")}
                  />
                  <label
                    className="btn btn-outline-secondary"
                    htmlFor={`${themeIdPrefix}-light`}
                  >
                    {commonT("themeLight")}
                  </label>
                  <input
                    type="radio"
                    className="btn-check"
                    name={`${themeIdPrefix}-theme`}
                    id={`${themeIdPrefix}-dark`}
                    checked={theme === "dark"}
                    onChange={() => onChangeTheme("dark")}
                  />
                  <label
                    className="btn btn-outline-secondary"
                    htmlFor={`${themeIdPrefix}-dark`}
                  >
                    {commonT("themeDark")}
                  </label>
                </div>
              </div>
              <div className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3">
                <span className="d-inline-flex align-items-center gap-2">
                  <Icon name="globe" className="text-body-secondary" />
                  <span>{commonT("languageLabel")}</span>
                </span>
                <div
                  className="btn-group btn-group-sm"
                  role="group"
                  aria-label={commonT("languageLabel")}
                >
                  {SUPPORTED_LOCALES.map((code) => (
                    <React.Fragment key={code}>
                      <input
                        type="radio"
                        className="btn-check"
                        name={`${localeIdPrefix}-locale`}
                        id={`${localeIdPrefix}-${code}`}
                        checked={locale === code}
                        onChange={() => setLocale(code)}
                      />
                      <label
                        className="btn btn-outline-secondary"
                        htmlFor={`${localeIdPrefix}-${code}`}
                      >
                        {LOCALE_LABELS[code]}
                      </label>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="small fw-medium text-body-secondary mb-2">
            {commonT("dataSection")}
          </h2>
          <div className="card border-0 bg-body rounded-3">
            <div className="list-group list-group-flush rounded-3 overflow-hidden">
              {dataActions}
              <button
                type="button"
                className="list-group-item list-group-item-action border-0 p-3 d-flex justify-content-between align-items-center gap-3"
                onClick={() => void handleExport()}
              >
                <span className="d-inline-flex align-items-center gap-2">
                  <Icon name="download" className="text-body-secondary" />
                  <span>{commonT("exportJson")}</span>
                </span>
              </button>
            </div>
          </div>
        </div>

        <div>
          <h2 className="small fw-medium text-body-secondary mb-2">
            {commonT("accountSection")}
          </h2>
          <div className="card border-0 bg-body rounded-3">
            <div className="list-group list-group-flush rounded-3 overflow-hidden">
              <div className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3">
                <span className="d-inline-flex align-items-center gap-2 text-truncate">
                  <Icon name="person-circle" className="text-body-secondary flex-shrink-0" />
                  <span className="text-truncate">{user}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-link btn-sm link-danger text-decoration-none p-0 d-inline-flex align-items-center gap-1 flex-shrink-0"
                  onClick={onLogout}
                >
                  <Icon name="box-arrow-right" />
                  <span>{commonT("logout")}</span>
                </button>
              </div>
              <div className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3">
                <span className="d-inline-flex align-items-center gap-2 text-body-secondary small">
                  <SyncIcon
                    isOnline={isOnline}
                    isSyncing={isSyncing}
                    unsyncedCount={unsyncedCount}
                  />
                  <span>{syncLabel}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 flex-shrink-0"
                  disabled={isSyncing || !isOnline}
                  onClick={onTriggerSync}
                >
                  {commonT("syncNow")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-body-secondary small text-center mt-4 mb-0">
        {appName} ·{" "}
        <a
          href={REPOSITORY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="link-secondary link-underline-opacity-0 link-underline-opacity-75-hover"
        >
          v{version}
        </a>
      </p>
    </section>
  );
}

const TIME_FRAME_LABELS: Record<TimeFrame, () => string> = {
  "7d": () => commonT("timeFrame7d"),
  "30d": () => commonT("timeFrame30d"),
  "12m": () => commonT("timeFrame12m"),
  all: () => commonT("timeFrameAll"),
};

export interface TimeFrameFilterProps {
  value: TimeFrame;
  onChange: (next: TimeFrame) => void;
  options?: readonly TimeFrame[];
  className?: string;
}

export function TimeFrameFilter({
  value,
  onChange,
  options = TIME_FRAMES,
  className = "",
}: TimeFrameFilterProps) {
  return (
    <div
      className={`btn-group btn-group-sm ${className}`.trim()}
      role="group"
      aria-label={commonT("timeFrameLabel")}
    >
      {options.map((frame) => {
        const active = value === frame;
        return (
          <button
            key={frame}
            type="button"
            className={
              active
                ? "btn btn-sm btn-secondary"
                : "btn btn-sm btn-outline-secondary"
            }
            aria-pressed={active}
            onClick={() => onChange(frame)}
          >
            {TIME_FRAME_LABELS[frame]()}
          </button>
        );
      })}
    </div>
  );
}

export interface SummaryStripItem {
  label: string;
  value: string;
}

export interface SummaryStripProps {
  items: readonly SummaryStripItem[];
  className?: string;
}

export function SummaryStrip({ items, className = "" }: SummaryStripProps) {
  if (items.length === 0) return null;

  return (
    <div
      className={`card border-0 bg-body rounded-3 px-3 py-2 mb-3 ${className}`.trim()}
    >
      <div className="d-flex flex-wrap column-gap-4 row-gap-2">
        {items.map((item) => (
          <div key={item.label} className="d-flex flex-column">
            <span className="small text-body-secondary">{item.label}</span>
            <span className="fw-semibold">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
