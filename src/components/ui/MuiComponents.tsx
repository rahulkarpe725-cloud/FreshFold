import type { ReactNode } from 'react'
import Button, { type ButtonProps } from '@mui/material/Button'
import Grid, { type GridProps } from '@mui/material/Grid'
import Paper, { type PaperProps } from '@mui/material/Paper'
import TextField, { type TextFieldProps } from '@mui/material/TextField'

export function AppButton(props: ButtonProps) {
  return <Button disableElevation size="small" variant="contained" {...props} />
}

export function AppTextField(props: TextFieldProps) {
  return <TextField fullWidth size="small" variant="outlined" {...props} />
}

export function AppGrid({
  children,
  ...props
}: GridProps & { children: ReactNode }) {
  return (
    <Grid container alignItems="flex-start" spacing={2} {...props}>
      {children}
    </Grid>
  )
}

export function AppGridItem({
  children,
  ...props
}: GridProps & { children: ReactNode }) {
  return <Grid {...props} size={props.size ?? { xs: 12 }}>{children}</Grid>
}

export function AppPanel({ children, ...props }: PaperProps) {
  return (
    <Paper elevation={0} {...props}>
      {children}
    </Paper>
  )
}
