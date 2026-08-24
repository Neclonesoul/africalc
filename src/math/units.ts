import Decimal from 'decimal.js';
import { CalcError } from './types';

export interface Unit {
  id: string;
  label: string;
  symbol: string;
  category: string;
  factor: string;
  offset?: string;
  aliases?: string[];
}

const unit = (id: string, label: string, symbol: string, category: string, factor: string, aliases: string[] = [], offset?: string): Unit =>
  ({ id, label, symbol, category, factor, aliases, ...(offset === undefined ? {} : { offset }) });

export const UNITS: readonly Unit[] = [
  unit('m', 'metre', 'm', 'Length', '1', ['metre', 'metres', 'meter', 'meters']),
  unit('km', 'kilometre', 'km', 'Length', '1000', ['kilometre', 'kilometres', 'kilometer', 'kilometers']),
  unit('cm', 'centimetre', 'cm', 'Length', '0.01'), unit('mm', 'millimetre', 'mm', 'Length', '0.001'),
  unit('in', 'inch', 'in', 'Length', '0.0254', ['inch', 'inches']), unit('ft', 'foot', 'ft', 'Length', '0.3048', ['foot', 'feet']),
  unit('mi', 'mile', 'mi', 'Length', '1609.344', ['mile', 'miles']),
  unit('m2', 'square metre', 'm²', 'Area', '1', ['m²', 'sqm']), unit('km2', 'square kilometre', 'km²', 'Area', '1000000', ['km²']),
  unit('ha', 'hectare', 'ha', 'Area', '10000', ['hectare', 'hectares']), unit('acre', 'acre', 'ac', 'Area', '4046.8564224', ['acres']),
  unit('m3', 'cubic metre', 'm³', 'Volume', '1', ['m³']), unit('l', 'litre', 'L', 'Volume', '0.001', ['litre', 'litres', 'liter', 'liters']),
  unit('ml', 'millilitre', 'mL', 'Volume', '0.000001'), unit('gal_uk', 'imperial gallon', 'gal (UK)', 'Volume', '0.00454609'),
  unit('kg', 'kilogram', 'kg', 'Mass', '1', ['kilogram', 'kilograms']), unit('g_mass', 'gram', 'g', 'Mass', '0.001', ['gram', 'grams']),
  unit('t', 'tonne', 't', 'Mass', '1000', ['tonne', 'tonnes']), unit('lb', 'pound', 'lb', 'Mass', '0.45359237', ['pound', 'pounds']),
  unit('s', 'second', 's', 'Time', '1', ['second', 'seconds']), unit('min', 'minute', 'min', 'Time', '60', ['minute', 'minutes']),
  unit('h', 'hour', 'h', 'Time', '3600', ['hour', 'hours']), unit('day', 'day', 'd', 'Time', '86400', ['days']),
  unit('mps', 'metres per second', 'm/s', 'Speed', '1', ['m/s', 'metre/second', 'metres/second']),
  unit('kmh', 'kilometres per hour', 'km/h', 'Speed', '0.2777777777777777777777777777777778', ['km/h', 'kph']),
  unit('mph', 'miles per hour', 'mph', 'Speed', '0.44704'), unit('knot', 'knot', 'kn', 'Speed', '0.5144444444444444444444444444444444', ['knots']),
  unit('mps2', 'metres per second squared', 'm/s²', 'Acceleration', '1', ['m/s2', 'm/s^2']), unit('g0_acc', 'standard gravity', 'g₀', 'Acceleration', '9.80665', ['g-force']),
  unit('celsius', 'Celsius', '°C', 'Temperature', '1', ['c', '°c', 'celsius'], '273.15'),
  unit('kelvin', 'kelvin', 'K', 'Temperature', '1', ['k', 'kelvin'], '0'),
  unit('fahrenheit', 'Fahrenheit', '°F', 'Temperature', '0.5555555555555555555555555555555556', ['f', '°f', 'fahrenheit'], '459.67'),
  unit('pa', 'pascal', 'Pa', 'Pressure', '1'), unit('kpa', 'kilopascal', 'kPa', 'Pressure', '1000'),
  unit('bar', 'bar', 'bar', 'Pressure', '100000'), unit('psi', 'pound per square inch', 'psi', 'Pressure', '6894.757293168'),
  unit('n', 'newton', 'N', 'Force', '1'), unit('kn', 'kilonewton', 'kN', 'Force', '1000'), unit('lbf', 'pound-force', 'lbf', 'Force', '4.4482216152605'),
  unit('j', 'joule', 'J', 'Energy', '1'), unit('kj', 'kilojoule', 'kJ', 'Energy', '1000'), unit('kwh', 'kilowatt-hour', 'kWh', 'Energy', '3600000'),
  unit('w', 'watt', 'W', 'Power', '1'), unit('kw', 'kilowatt', 'kW', 'Power', '1000'), unit('mw_power', 'megawatt', 'MW', 'Power', '1000000'), unit('hp', 'mechanical horsepower', 'hp', 'Power', '745.69987158227022'),
  unit('hz', 'hertz', 'Hz', 'Frequency', '1'), unit('khz', 'kilohertz', 'kHz', 'Frequency', '1000'), unit('mhz', 'megahertz', 'MHz', 'Frequency', '1000000'),
  unit('rad', 'radian', 'rad', 'Angle', '1'), unit('deg', 'degree', '°', 'Angle', '0.0174532925199432957692369076848861', ['degree', 'degrees']), unit('grad', 'gradian', 'gon', 'Angle', '0.0157079632679489661923132169163975'),
  unit('byte', 'byte', 'B', 'Data', '1', ['bytes']), unit('kb', 'kilobyte', 'kB', 'Data', '1000'), unit('mb', 'megabyte', 'MB', 'Data', '1000000'), unit('gb', 'gigabyte', 'GB', 'Data', '1000000000'),
  unit('kib', 'kibibyte', 'KiB', 'Data', '1024'), unit('mib', 'mebibyte', 'MiB', 'Data', '1048576'), unit('gib', 'gibibyte', 'GiB', 'Data', '1073741824'),
  unit('a', 'ampere', 'A', 'Current', '1'), unit('ma', 'milliampere', 'mA', 'Current', '0.001'), unit('ua', 'microampere', 'µA', 'Current', '0.000001', ['μa', 'µa']),
  unit('v', 'volt', 'V', 'Voltage', '1'), unit('mv', 'millivolt', 'mV', 'Voltage', '0.001'), unit('kv', 'kilovolt', 'kV', 'Voltage', '1000'),
  unit('ohm', 'ohm', 'Ω', 'Resistance', '1', ['ω', 'ohms']), unit('kohm', 'kilohm', 'kΩ', 'Resistance', '1000'), unit('mohm', 'megohm', 'MΩ', 'Resistance', '1000000'),
  unit('lps', 'litres per second', 'L/s', 'Flow', '0.001', ['l/s']), unit('lpm', 'litres per minute', 'L/min', 'Flow', '0.00001666666666666666666666666666667', ['l/min']), unit('m3h', 'cubic metres per hour', 'm³/h', 'Flow', '0.0002777777777777777777777777777778', ['m3/h']),
  unit('kgm3', 'kilograms per cubic metre', 'kg/m³', 'Density', '1', ['kg/m3']), unit('gcm3', 'grams per cubic centimetre', 'g/cm³', 'Density', '1000', ['g/cm3'])
] as const;

const aliasMap = new Map<string, Unit>();
for (const item of UNITS) for (const alias of [item.id, item.symbol, item.label, ...(item.aliases || [])]) aliasMap.set(alias.toLowerCase(), item);

export const UNIT_CATEGORIES = [...new Set(UNITS.map((item) => item.category))];
export const unitsFor = (category: string): Unit[] => UNITS.filter((item) => item.category === category);
export const findUnit = (idOrAlias: string): Unit | undefined => aliasMap.get(idOrAlias.trim().toLowerCase());

export function convert(value: Decimal.Value, fromId: string, toId: string): Decimal {
  const from = findUnit(fromId); const to = findUnit(toId);
  if (!from || !to) throw new CalcError('UNKNOWN', `Unknown unit: ${!from ? fromId : toId}`);
  if (from.category !== to.category) throw new CalcError('DOMAIN', `Cannot convert ${from.category.toLowerCase()} to ${to.category.toLowerCase()}`);
  const input = new Decimal(value);
  const base = from.category === 'Temperature'
    ? input.add(from.offset || 0).mul(from.factor)
    : input.mul(from.factor);
  return from.category === 'Temperature'
    ? base.div(to.factor).sub(to.offset || 0)
    : base.div(to.factor);
}

export function parseConversionCommand(input: string): { value: Decimal; from: Unit; to: Unit; result: Decimal } | undefined {
  const match = /^\s*(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*(.+?)\s+(?:in|to|→)\s+(.+?)\s*$/i.exec(input);
  if (!match) return undefined;
  const from = findUnit(match[2]!); const to = findUnit(match[3]!);
  if (!from || !to) return undefined;
  const value = new Decimal(match[1]!);
  return { value, from, to, result: convert(value, from.id, to.id) };
}
