const fs = require('fs');

const inputFile = 'um_locations.json';
const outputFile = 'java_seeder_snippet.txt';

const main = () => {
    if (!fs.existsSync(inputFile)) {
        console.log("Input file not found yet.");
        return;
    }

    const raw = fs.readFileSync(inputFile, 'utf-8');
    let locations = [];
    try {
        locations = JSON.parse(raw);
    } catch (e) {
        console.log("Error parsing JSON (maybe incomplete?)", e);
        return;
    }

    let javaCode = '// ==========================================\n// AUTO-GENERATED LOCATIONS (Nominatim)\n// ==========================================\n\n';

    locations.forEach(loc => {
        const slug = generateSlug(loc.name);
        // Shorten name if too long
        const displayName = loc.name.length > 50 ? loc.name.substring(0, 47) + '...' : loc.name;

        javaCode += `            createLocation(locs, locationRepository, "${slug}", "${displayName}", "${loc.type}", ${loc.lat}, ${loc.lng});\n`;
    });

    fs.writeFileSync(outputFile, javaCode);
    console.log(`Generated Java code for ${locations.length} locations in ${outputFile}`);
};

const generateSlug = (name) => {
    return name.toLowerCase()
        .replace(/university of malaya/g, '')
        .replace(/universiti malaya/g, '')
        .replace(/fakulti/g, 'fac')
        .replace(/faculty of/g, 'fac')
        .replace(/residential college/g, 'kk')
        .replace(/kolej kediaman/g, 'kk')
        .replace(/perpustakaan/g, 'lib')
        .replace(/library/g, 'lib')
        .replace(/department of/g, 'dept')
        .replace(/jabatan/g, 'dept')
        .replace(/centre/g, 'ctr')
        .replace(/pusat/g, 'ctr')
        .replace(/akademi/g, 'acad')
        .replace(/academy/g, 'acad')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .substring(0, 25); // Limit length
};

main();
