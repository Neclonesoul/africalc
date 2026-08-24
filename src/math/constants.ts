export interface ScientificConstant {
  key: string;
  name: string;
  symbol: string;
  value: string;
  unit: string;
  exact?: boolean;
}

// SI defining constants are exact. Remaining values are CODATA 2022 recommended values.
export const SCIENTIFIC_CONSTANTS: readonly ScientificConstant[] = [
  { key: 'c', name: 'Speed of light in vacuum', symbol: 'c', value: '299792458', unit: 'm s⁻¹', exact: true },
  { key: 'h', name: 'Planck constant', symbol: 'h', value: '6.62607015e-34', unit: 'J Hz⁻¹', exact: true },
  { key: 'e_charge', name: 'Elementary charge', symbol: 'e', value: '1.602176634e-19', unit: 'C', exact: true },
  { key: 'k_b', name: 'Boltzmann constant', symbol: 'k', value: '1.380649e-23', unit: 'J K⁻¹', exact: true },
  { key: 'n_a', name: 'Avogadro constant', symbol: 'Nₐ', value: '6.02214076e23', unit: 'mol⁻¹', exact: true },
  { key: 'g', name: 'Newtonian gravitational constant', symbol: 'G', value: '6.67430e-11', unit: 'm³ kg⁻¹ s⁻²' },
  { key: 'g0', name: 'Standard acceleration of gravity', symbol: 'g₀', value: '9.80665', unit: 'm s⁻²', exact: true },
  { key: 'r', name: 'Molar gas constant', symbol: 'R', value: '8.31446261815324', unit: 'J mol⁻¹ K⁻¹', exact: true }
] as const;
