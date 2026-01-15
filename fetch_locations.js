const fs = require('fs');
const https = require('https');

const inputFile = 'locations_list.txt';
const outputFile = 'um_locations.json';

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

    // Initialize array or load existing
    let results = [];
    if (fs.existsSync(outputFile)) {
        try {
            results = JSON.parse(fs.readFileSync(outputFile, 'utf-8'));
        } catch (e) {
            results = [];
        }
    }

    console.log(`Starting/Resuming fetch for ${lines.length} locations...`);

    for (const line of lines) {
        // Skip if already found
        const existing = results.find(r => r.fullName === line);
        if (existing) {
            // console.log(`Skipping found: ${line}`);
            continue;
        }

        process.stdout.write(`Processing: ${line}... `);

        let foundPlace = null;
        let successStrategy = 0;

        // Strategy 1: Exact line
        let data = await fetchWithQuery(line);
        await sleep(1100);
        if (data && data.length > 0) { foundPlace = data[0]; successStrategy = 1; }

        const shortName = line.replace(/Universit(y|i) (of )?Malaya /gi, '').trim();

        // Strategy 2: Short Name + ", Universiti Malaya"
        if (!foundPlace) {
            const q2 = `${shortName}, Universiti Malaya`;
            data = await fetchWithQuery(q2);
            await sleep(1100);
            if (data && data.length > 0) { foundPlace = data[0]; successStrategy = 2; }
        }

        // Strategy 3: Short Name + ", Kuala Lumpur"
        if (!foundPlace) {
            const q3 = `${shortName}, Kuala Lumpur`;
            data = await fetchWithQuery(q3);
            await sleep(1100);
            if (data && data.length > 0) { foundPlace = data[0]; successStrategy = 3; }
        }

        // Strategy 4: English fallback (replace Fakulti -> Faculty of)
        if (!foundPlace && line.includes('Fakulti')) {
            const engName = shortName.replace('Fakulti', 'Faculty of').replace('Sains', 'Science').replace('Kejuruteraan', 'Engineering');
            const q4 = `${engName}, Kuala Lumpur`;
            data = await fetchWithQuery(q4);
            await sleep(1100);
            if (data && data.length > 0) { foundPlace = data[0]; successStrategy = 4; }
        }

        if (foundPlace) {
            const lat = parseFloat(foundPlace.lat);
            const lng = parseFloat(foundPlace.lon);

            if (lat >= MIN_LAT && lat <= MAX_LAT && lng >= MIN_LNG && lng <= MAX_LNG) {
                console.log(`✅ Found (Strat ${successStrategy})`);
                const newRecord = {
                    name: shortName,
                    fullName: line,
                    lat: lat,
                    lng: lng,
                    type: determineType(line),
                    nominatimName: foundPlace.display_name
                };
                results.push(newRecord);
                // SAVE IMMEDIATELY
                fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));
            } else {
                console.log(`❌ Out of bounds (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
            }
        } else {
            console.log('❌ Not found');
        }
    }

    console.log(`\nDone! Saved ${results.length} locations to ${outputFile}`);
};

const determineType = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes('college') || lower.includes('residential') || lower.includes('house') || lower.includes('kolej') || lower.includes('kediaman')) return 'residential';
    if (lower.includes('faculty') || lower.includes('library') || lower.includes('department') || lower.includes('studies') || lower.includes('fakulti') || lower.includes('perpustakaan')) return 'academic';
    if (lower.includes('cafe') || lower.includes('food') || lower.includes('dining') || lower.includes('kitchen') || lower.includes('cipe') || lower.includes('makan')) return 'food';
    return 'facility';
};

main();
