const fs = require('fs');
const https = require('https');

const inputFile = 'locations_v2.txt';
const outputFile = 'um_locations_v2.json';

// UM Bounds (Approximate) 
const MIN_LAT = 3.10;
const MAX_LAT = 3.14;
const MIN_LNG = 101.63;
const MAX_LNG = 101.68;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchWithQuery = (query) => {
    return new Promise((resolve) => {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
        const options = { headers: { 'User-Agent': 'UMDeliveryApp/1.0 (academic project)' } };

        https.get(url, options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    resolve(json);
                } catch (e) {
                    resolve([]);
                }
            });
        }).on('error', () => resolve([]));
    });
};

const main = async () => {
    const rawList = fs.readFileSync(inputFile, 'utf-8');
    const lines = rawList.split('\n').filter(line => line.trim().length > 0);

    let results = [];
    console.log(`Starting targeted fetch for ${lines.length} locations...`);

    for (const line of lines) {
        process.stdout.write(`Processing: ${line}... `);

        // Strategy 1: Exact line
        let data = await fetchWithQuery(line);
        await sleep(1100);

        // Strategy 2: Remove University suffix/prefix if failing
        if (!data || data.length === 0) {
            const shortName = line.replace(/Universit(y|i) (of )?Malaya/gi, '').trim();
            const q2 = `${shortName}, Kuala Lumpur`;
            data = await fetchWithQuery(q2);
            await sleep(1100);
        }

        if (data && data.length > 0) {
            const place = data[0];
            const lat = parseFloat(place.lat);
            const lng = parseFloat(place.lon);

            if (lat >= MIN_LAT && lat <= MAX_LAT && lng >= MIN_LNG && lng <= MAX_LNG) {
                console.log(`✅ Found: ${place.display_name.substring(0, 30)}...`);
                results.push({
                    originalQuery: line,
                    name: line.replace(/Universit(y|i) (of )?Malaya/gi, '').trim(),
                    lat: lat,
                    lng: lng,
                    nominatimName: place.display_name
                });
            } else {
                console.log(`❌ Out of bounds (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
            }
        } else {
            console.log('❌ Not found');
        }
    }

    fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));
    console.log(`\nDone! Saved ${results.length} locations to ${outputFile}`);
};

main();
