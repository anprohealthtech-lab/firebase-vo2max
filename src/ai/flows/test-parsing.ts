import 'dotenv/config';
import { parseExcelData } from './parse-excel-data';

async function runTest() {
    // Create a simple CSV content
    const csvContent = `Time,HR,VO2,VCO2
0:00,120,1500,1200
0:10,125,1600,1300
0:20,130,1700,1400`;

    // Convert to Base64
    const base64Data = Buffer.from(csvContent).toString('base64');

    console.log('Testing parseExcelData with sample CSV...');
    try {
        const result = await parseExcelData({ excelData: base64Data });
        console.log('Parsing Result:', JSON.stringify(result, null, 2));

        // Verification checks
        if (result.vo2Values.length === 3 && result.vco2Values.length === 3 && result.hrValues.length === 3) {
            console.log('SUCCESS: Array lengths are correct.');
        } else {
            console.error('FAILURE: Array lengths are incorrect.');
        }

        // Check unit conversion (1500 ml -> 1.5 L)
        if (result.vo2Values[0] === 1.5) {
            console.log('SUCCESS: VO2 unit conversion correct (ml -> L).');
        } else {
            console.error(`FAILURE: VO2 unit conversion incorrect. Expected 1.5, got ${result.vo2Values[0]}`);
        }

    } catch (error) {
        console.error('Test Failed:', error);
    }
}

runTest();
