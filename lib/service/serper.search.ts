import TurndownService from 'turndown'
import * as process from "node:process";

const turndownService = new TurndownService().addRule('notLink', {
    filter: ['a'],
    replacement: (content) => ''
})

const  apiKey = process.env.VITE_SERPER_API_KEY ;

turndownService.remove(['script', 'style', 'meta', 'link', 'iframe', 'head', 'a'])

export async function search(topic: string) {
    const myHeaders = new Headers();
    myHeaders.append("X-API-KEY", apiKey);
    myHeaders.append("Content-Type", "application/json");

    const raw = JSON.stringify({
        "q": topic,
        "gl": "cn",
        location: 'China',
        hl: 'zh-CN',
        num: 5
    });

    const requestOptions: RequestInit = {
        method: "POST",
        headers: myHeaders,
        body: raw,
        redirect: "follow"
    };

    let searchResult = ''

    try {
        const response = await fetch("https://google.serper.dev/search", requestOptions);
        const result = await response.json();
        if (result.answerBox) {
            searchResult += `${result.answerBox.snippet}\n\n${result.answerBox.snippetHeightlighted?.join('\n')}\n\n`
        }
        if (result.organic) {
            result.organic.forEach((item: any) => {
                searchResult += `## ${item.title}\n${item.snippet}\n\n`
            })
        }

        if (topic.includes('site:')) {
            let url = topic.split('site:')[1]
            if (!url.startsWith('http')) {
                url = `https://${url}`
            }
            const response = await fetch(url)
            const html = await response.text()
            const content = turndownService.turndown(html)
            if (result) {
                searchResult += `##原文\n\n${content}\n\n`
            }
        }
        return {query: topic, result: searchResult}
    } catch (error) {
        console.error(error);
        return {query: topic, result: ''}
    }

}
