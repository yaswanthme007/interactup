import india from '@/content/india.json'
/** Latitude and longitude. The map uses a plain straight-line projection, so two numbers place any city. */
const at: Record<string, [number, number]> = {
  Agra: [27.18, 78.01], Ahmedabad: [23.02, 72.57], Amritsar: [31.63, 74.87], Bengaluru: [12.97, 77.59], Bhopal: [23.26, 77.41], Bhubaneswar: [20.3, 85.82], Chandigarh: [30.73, 76.78], Chennai: [13.08, 80.27], Coimbatore: [11.02, 76.96], Dehradun: [30.32, 78.03], 'Delhi NCR': [28.61, 77.21], Guwahati: [26.14, 91.74], Hyderabad: [17.39, 78.49], Imphal: [24.82, 93.94], Indore: [22.72, 75.86], Jaipur: [26.91, 75.79], Jammu: [32.73, 74.86], Jodhpur: [26.24, 73.02], Kanpur: [26.45, 80.33], Kochi: [9.93, 76.27], Kolkata: [22.57, 88.36], Lucknow: [26.85, 80.95], Madurai: [9.93, 78.12], Mangaluru: [12.91, 74.86], Mumbai: [19.08, 72.88], Mysuru: [12.3, 76.64], Nagpur: [21.15, 79.09], Panaji: [15.49, 73.83], Patna: [25.59, 85.14], Pune: [18.52, 73.86], Raipur: [21.25, 81.63], Rajkot: [22.3, 70.8], Ranchi: [23.34, 85.31], Shillong: [25.57, 91.88], Srinagar: [34.08, 74.8], Surat: [21.17, 72.83], Thiruvananthapuram: [8.52, 76.94], Tiruchirappalli: [10.79, 78.7], Varanasi: [25.32, 82.97], Vijayawada: [16.51, 80.65], Visakhapatnam: [17.69, 83.22],
}
export const cities = Object.keys(at)
export const isCity = (c: string) => c in at
export const mapXY = (c: string): [number, number] => { const [la, lo] = at[c]; return [-0.3017 + (lo - 72.88) * 0.030484, 0.2197 + (la - 28.61) * 0.03286] }
export const mapPoints = india.points as number[]
