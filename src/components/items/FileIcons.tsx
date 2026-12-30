import type { ComponentPropsWithoutRef } from "react";

import { getFileExtension } from "@/lib/file-types";

interface FileIconProps extends ComponentPropsWithoutRef<"svg"> {
  /** Width and height. Default: 32. */
  size?: number | string;
  /** Accessible name. Without it the icon is hidden from screen readers. */
  title?: string;
}

/**
 * Every shape uses currentColor, and the brand color is set as an SVG
 * attribute, so a `color` prop or a CSS class (e.g. "text-red-500") overrides it.
 */
function createIcon(name: string, defaultColor: string, glyph: string, label: string) {
  function Icon({ size = 32, title, ...props }: FileIconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="none"
        color={defaultColor}
        strokeLinecap="round"
        strokeLinejoin="round"
        role={title ? "img" : undefined}
        aria-hidden={title ? undefined : true}
        {...props}
      >
        {title ? <title>{title}</title> : null}
        {/* Page and folded corner */}
        <path
          d="M8.5 2H20L26 8V27.5A2.5 2.5 0 0 1 23.5 30H8.5A2.5 2.5 0 0 1 6 27.5V4.5A2.5 2.5 0 0 1 8.5 2Z"
          fill="currentColor"
          fillOpacity={0.12}
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <path d="M20 2V6.5A1.5 1.5 0 0 0 21.5 8H26" stroke="currentColor" strokeWidth={1.5} />
        {/* Symbol */}
        <path d={glyph} stroke="currentColor" strokeWidth={1.4} />
        {/* Label */}
        <rect x={2} y={18} width={28} height={10} rx={2} fill="currentColor" />
        <path d={label} stroke="#fff" strokeWidth={1.35} />
      </svg>
    );
  }
  Icon.displayName = name;
  return Icon;
}

const PdfIcon = createIcon(
  "PdfIcon",
  "#D22F3C",
  "M11 9.5H14.5V12.5H11ZM17.5 9.8H21M17.5 12.4H21M11 15.4H21",
  "M8.5 25.8V20.2H10.6A1.6 1.6 0 0 1 10.6 23.5H8.5M14.4 20.2V25.8H15.8A2.2 2.2 0 0 0 18 23.6V22.4A2.2 2.2 0 0 0 15.8 20.2ZM23.5 20.2H20.3V25.8M20.3 23H23",
);

const TxtIcon = createIcon(
  "TxtIcon",
  "#64748B",
  "M11 9.8H21M11 12.6H21M11 15.4H17",
  "M8.3 20.2H11.9M10.1 20.2V25.8M14.2 20.2L17.8 25.8M17.8 20.2L14.2 25.8M20.1 20.2H23.7M21.9 20.2V25.8",
);

const MdIcon = createIcon(
  "MdIcon",
  "#2F6FE0",
  "M14.6 9.2L13.4 15.8M18.6 9.2L17.4 15.8M12 11.3H20.4M11.6 13.7H20",
  "M10.95 25.8V20.2L13.05 23.4L15.15 20.2V25.8M17.45 20.2V25.8H18.85A2.2 2.2 0 0 0 21.05 23.6V22.4A2.2 2.2 0 0 0 18.85 20.2Z",
);

const JsonIcon = createIcon(
  "JsonIcon",
  "#A16207",
  "M14 9.2C12.6 9.2 12.8 10.2 12.8 11C12.8 11.9 12.4 12.5 11.4 12.5C12.4 12.5 12.8 13.1 12.8 14C12.8 14.8 12.6 15.8 14 15.8M18 9.2C19.4 9.2 19.2 10.2 19.2 11C19.2 11.9 19.6 12.5 20.6 12.5C19.6 12.5 19.2 13.1 19.2 14C19.2 14.8 19.4 15.8 18 15.8",
  "M8.75 20.2V24.3A1.5 1.5 0 0 1 5.75 24.3M14.35 21.1C14.05 20.5 13.45 20.2 12.75 20.2C11.75 20.2 11.15 20.8 11.15 21.6C11.15 23.4 14.45 22.6 14.45 24.4C14.45 25.2 13.75 25.8 12.75 25.8C11.95 25.8 11.35 25.5 11.05 24.9M18.55 20.2A1.8 1.8 0 0 1 20.35 22V24A1.8 1.8 0 0 1 16.75 24V22A1.8 1.8 0 0 1 18.55 20.2ZM22.65 25.8V20.2L26.25 25.8V20.2",
);

const YamlIcon = createIcon(
  "YamlIcon",
  "#8A48D8",
  "M11 9.8H16M13.5 12.6H21M13.5 15.4H19M11 9.8V15.4",
  "M5.35 20.2L7.15 23L8.95 20.2M7.15 23V25.8M11.25 25.8L13.05 20.2L14.85 25.8M11.95 23.9H14.15M17.15 25.8V20.2L19.25 23.4L21.35 20.2V25.8M23.65 20.2V25.8H26.65",
);

const YmlIcon = createIcon(
  "YmlIcon",
  "#8A48D8",
  "M11 9.8H16M13.5 12.6H21M13.5 15.4H19M11 9.8V15.4",
  "M8.3 20.2L10.1 23L11.9 20.2M10.1 23V25.8M14.2 25.8V20.2L16.3 23.4L18.4 20.2V25.8M20.7 20.2V25.8H23.7",
);

const TomlIcon = createIcon(
  "TomlIcon",
  "#B4532A",
  "M12.8 9.3H11V15.7H12.8M19.2 9.3H21V15.7H19.2M14.3 11.4H17.7M14.3 13.6H17.7",
  "M5.35 20.2H8.95M7.15 20.2V25.8M13.05 20.2A1.8 1.8 0 0 1 14.85 22V24A1.8 1.8 0 0 1 11.25 24V22A1.8 1.8 0 0 1 13.05 20.2ZM17.15 25.8V20.2L19.25 23.4L21.35 20.2V25.8M23.65 20.2V25.8H26.65",
);

const IniIcon = createIcon(
  "IniIcon",
  "#0E7C86",
  "M11 10.5H12.4M15.6 10.5H21M11 14.5H16.4M19.6 14.5H21M14 9.2V11.8M18 13.2V15.8",
  "M11.9 20.2V25.8M14.2 25.8V20.2L17.8 25.8V20.2M20.1 20.2V25.8",
);

const XmlIcon = createIcon(
  "XmlIcon",
  "#C03287",
  "M13 9.8L10.4 12.5L13 15.2M19 9.8L21.6 12.5L19 15.2M17 9.2L15 15.8",
  "M8.3 20.2L11.9 25.8M11.9 20.2L8.3 25.8M14.2 25.8V20.2L16.3 23.4L18.4 20.2V25.8M20.7 20.2V25.8H23.7",
);

const CsvIcon = createIcon(
  "CsvIcon",
  "#1B7F47",
  "M11 9.5H21V15.5H11ZM11 12.5H21M16 9.5V15.5",
  "M11.95 21.4C11.65 20.6 11.05 20.2 10.25 20.2A1.8 1.8 0 0 0 8.45 22V24A1.8 1.8 0 0 0 10.25 25.8C11.05 25.8 11.65 25.4 11.95 24.6M17.55 21.1C17.25 20.5 16.65 20.2 15.95 20.2C14.95 20.2 14.35 20.8 14.35 21.6C14.35 23.4 17.65 22.6 17.65 24.4C17.65 25.2 16.95 25.8 15.95 25.8C15.15 25.8 14.55 25.5 14.25 24.9M19.95 20.2L21.75 25.8L23.55 20.2",
);

const FILE_TYPE_ICONS = new Map([
  ["pdf", PdfIcon],
  ["txt", TxtIcon],
  ["md", MdIcon],
  ["json", JsonIcon],
  ["yaml", YamlIcon],
  ["yml", YmlIcon],
  ["toml", TomlIcon],
  ["ini", IniIcon],
  ["xml", XmlIcon],
  ["csv", CsvIcon],
]);

// The icon for a file's extension; undefined if the extension is unknown.
export function getFileTypeIcon(fileName: string) {
  return FILE_TYPE_ICONS.get(getFileExtension(fileName));
}
