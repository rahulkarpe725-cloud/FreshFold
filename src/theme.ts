import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    primary: { main: '#315b47', dark: '#244b38', light: '#e8f4e9' },
    secondary: { main: '#718078' },
    background: { default: '#f7f8f6', paper: '#ffffff' },
    error: { main: '#b94f47' },
    success: { main: '#42865c' },
    text: { primary: '#34443b', secondary: '#859089' },
  },
  typography: {
    fontFamily: "'DM Sans', 'Noto Sans Devanagari', 'Segoe UI', sans-serif",
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 9 },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: { border: '1px solid #e8ece7' },
      },
    },
    MuiButton: {
      defaultProps: { disableRipple: true },
    },
    MuiTextField: {
      defaultProps: { autoComplete: 'off' },
    },
  },
})
