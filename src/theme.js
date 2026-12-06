import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#7C9CFF' },
    secondary: { main: '#F472B6' },
    background: { default: '#0B0F1A', paper: '#121A2B' },
    text: { primary: '#E8EDF8', secondary: '#9AA9C4' },
    divider: 'rgba(148,163,184,.18)'
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"PingFang SC","Microsoft YaHei","Segoe UI",system-ui,sans-serif',
    fontSize: 13
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
    MuiCssBaseline: {
      styleOverrides: { body: { backgroundColor: '#0B0F1A' } }
    }
  }
});
