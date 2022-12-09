import { fetchOffers, populateChampion, populateChromas, populateSkins } from "./fetch";
import { JsonStorageDatabase } from './database';
import dotenv from 'dotenv'
dotenv.config()

async function main() {
    let offers = await fetchOffers()
    //populating db if its first time
    if(await JsonStorageDatabase.storeJson(offers)) console.log("new version of json saved")
    populateChampion(offers).then(() => {
        console.log('im done populating champs')
        populateSkins(offers).then(() => {
            console.log('im done populating skins')
             populateChromas(offers).then(() => {
                console.log('im done populating chromas')
            })
            
        })

    })

}
main() 