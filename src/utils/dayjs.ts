import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

dayjs.extend(utc)

export const toUTC8 = (time: string): dayjs.Dayjs => {
  return dayjs.utc(time).utcOffset(8)
}

export const formatUTC8 = (time: string, format = 'MMM D, HH:mm'): string => {
  return toUTC8(time).format(format)
}

export const formatUTC8Full = (time: string): string => {
  return toUTC8(time).format('MMM D, YYYY HH:mm:ss')
}

export const formatUTC8Time = (time: string): string => {
  return toUTC8(time).format('HH:mm')
}

export default dayjs
