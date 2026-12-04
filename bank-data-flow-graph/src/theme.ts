import { createTheme } from "@mui/material/styles";

/** 专业银行运维深色主题。与设计稿色板对齐。 */
export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#5ec4ee" },
    secondary: { main: "#e0b43a" },
    background: { default: "#0c1117", paper: "#151c25" },
    text: { primary: "#e8eef4", secondary: "#8b9aab" },
    divider: "#2a3544",
  },
  typography: {
    fontFamily:
      '"Noto Sans CJK SC", "Noto Sans SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif',
    fontSize: 14,
  },
  shape: { borderRadius: 4 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: "#0c1117", color: "#e8eef4" },
      },
    },
    MuiButton: { styleOverrides: { root: { textTransform: "none" } } },
    MuiToggleButton: { styleOverrides: { root: { textTransform: "none", borderColor: "#3a4658" } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: "#0c1117" },
      },
    },
  },
});
