
console.log("MTG Duplicate Detector: Magic and Monsters detected.");

const productLinks = [
    ...new Map(
        [...document.querySelectorAll('a[href*="/products/"]')]
            .map(link => [link.href, link])
    ).values()
];

console.log("Unique products found:", productLinks.length);

function extractCardDetails(link) {
    const productText = link.innerText.trim();

    const match = productText.match(
        /^(.*?)\s*\[([A-Z0-9]+)\s*-\s*([A-Z0-9]+)\]$/
    );

    if (!match) {
        return null;
    }

    return {
        cardName: match[1].trim(),
        setCode: match[2],
        collectorNumber: match[3],
        url: link.href
    };
}

const detectedCards = productLinks
    .map(extractCardDetails)
    .filter(card => card !== null);

console.log("Successfully identified cards:", detectedCards.length);
console.table(detectedCards);

function normaliseCardName(name) {
    return name
        .toLowerCase()
        .replace(/\s*\([^)]*\)/g, "")
        .replace(/[^a-z0-9]/g, "")
        .trim();
}

async function checkCollection() {
    try {
        const result = await chrome.storage.local.get("collection");
        const collection = result.collection || [];

        console.log("Cards in local collection:", collection.length);

        detectedCards.forEach(detectedCard => {
            const ownedCard = collection.find(entry =>
                normaliseCardName(entry.card?.name || "") ===
                normaliseCardName(detectedCard.cardName)
            );

            console.log({
                card: detectedCard.cardName,
                alreadyOwned: Boolean(ownedCard)
            });

            if (!ownedCard) {
                return;
            }

            const productLink = productLinks.find(
                link => link.href === detectedCard.url
            );

            if (!productLink) {
                console.log("Product link not found:", detectedCard.cardName);
                return;
            }

            const productContainer =
                productLink.closest(".card-wrapper") ||
                productLink.closest(".card") ||
                productLink.parentElement;

            if (!productContainer) {
                console.log("Product container not found:", detectedCard.cardName);
                return;
            }

            if (productContainer.querySelector(".mtg-duplicate-warning")) {
                return;
            }

            const warning = document.createElement("div");

            warning.className = "mtg-duplicate-warning";
            warning.textContent = "Already in your collection";

            warning.style.cssText = `
                display: block;
                background: #a83232;
                color: white;
                padding: 8px;
                margin: 8px 0;
                border-radius: 4px;
                font-size: 12px;
                font-weight: bold;
                text-align: center;
            `;

            productLink.insertAdjacentElement("afterend", warning);

            console.log("Warning inserted:", detectedCard.cardName);
        });

    } catch (error) {
        console.error("Collection check failed:", error);
    }
}

checkCollection();
