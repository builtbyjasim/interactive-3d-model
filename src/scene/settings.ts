export const presets=['Aerial overview','Front exterior','Rear exterior','Left exterior','Right exterior','Goat floor interior','Chicken floor interior','Top view','Feed warehouse interior','Owner room interior','Waste inspection','Pickup access'] as const
export type Preset=typeof presets[number]
