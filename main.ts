import { fetchOffers, populateChampion, populateChromas, populateSkins } from "./fetch";
import { JsonStorageDatabase } from './database';
import dotenv from 'dotenv'
import { DiscordController } from './discord/discord';
dotenv.config()

async function main() {
    let offers = await fetchOffers()
    //populating db if its first time
    if(await JsonStorageDatabase.storeJson(offers)){
        console.log("new version of json saved")
        populateChampion(offers).then(() => {
            console.log('im done populating champs')
            populateSkins(offers).then(() => {
                console.log('im done populating skins')
                 populateChromas(offers).then(() => {
                    console.log('im done populating chromas')
                })
                
            })
    
        })
    }else{
        console.log("didnt need to populate since json didnt change")
    }
    
    let discordClient = new DiscordController(process.env.TOKEN!)
}
main() 