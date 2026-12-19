export const DEFAULT_IMAGE = `${import.meta.env.BASE_URL}products/technolight-optima-50.jpg`
export const DEFAULT_VIDEO = `${import.meta.env.BASE_URL}products/technolight-optima-50.mp4`

const installationTitles: Record<string, string> = {
  'technolight-optima': 'Монтаж каменной ваты',
  'technolight-extra': 'Утепление скатной кровли',
  'rafinad-therm': 'Укладка пенополистирола на пол',
  'rafinad-facade': 'Утепление фасада',
  'logicpir-banya': 'Монтаж фольгированных PIR-плит',
  'logicpir-skhm': 'Укладка PIR-плит на кровлю',
}

// В массовом каталоге одна марка используется для нескольких видов работ.
// Выбираем пример монтажа из той же группы утеплителей, сохраняя фото товара.
function installationVideo(url: string, name: string) {
  if (/^Утепление (кровли|мансарды) — /i.test(name)) {
    return url.replace('/technolight-optima-50.mp4', '/technolight-extra-50.mp4')
  }
  if (/^Утепление (пола|перекрытия) — /i.test(name)) {
    return url.replace('/rafinad-facade-50.mp4', '/rafinad-therm-50.mp4')
  }
  return url
}

export function getMaterialVideo(url: string, name: string) {
  const source = installationVideo(url, name)
  const product = source.match(/\/products\/([a-z-]+)-50\.mp4$/)?.[1]
  const title = product && installationTitles[product]
  return {
    src: title ? `${source}?v=studio1` : source,
    poster: title ? `${import.meta.env.BASE_URL}products/${product}-install.jpg?v=studio1` : undefined,
    title,
  }
}
