import { APIApplicationCommandOptionChoice, ApplicationCommandChannelOption, ApplicationCommandOptionChannelTypesMixin, REST, Routes, SlashCommandBuilder } from "discord.js";
import dotenv from 'dotenv'
import { ChampionDatabase, Skin, SkinCollectionDatabase, Champion } from '../database';
dotenv.config()

let commands: any[] = []
let unknownObject: any = {}
ChampionDatabase.getAll().forEach((doc) => {
    let champ = doc as unknown as Champion
    let choices: APIApplicationCommandOptionChoice<string>[] = []
     

    SkinCollectionDatabase.getAllForChamp(champ.id).forEach(document => {
        let skin = document as unknown as Skin
        if (skin.name == undefined) console.log(skin)
        choices.push({ name: stringCleanUp(skin.name), value: skin.name } as APIApplicationCommandOptionChoice<string>)
    }).then(x => {
        unknownObject[champ.name] = choices
        
    })


}).then(x => {
    //create commands here with autocomplete
    //https://discordjs.guide/slash-commands/autocomplete.html#sending-results
    commands.push({
        data:new SlashCommandBuilder()
            .setName(stringCleanUp(stringCleanUp("select")))
            .addStringOption(option => option.setName('skin')
                .setRequired(true)
                .setDescription("this is a description")
                .addChoices(...choices))
            .addStringOption(option => 
                option.setName('champ')
                .setRequired(true)
                .addChoices(...choices)
            )
            .setDescription('this is also a description')
    }.data.toJSON())




    if (process.env.TOKEN == undefined) throw new Error("no Token provided");
    if (process.env.CLIENT_ID == undefined) throw new Error("no Client ID provided");
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN)
    console.log(process.env.CLIENT_ID)
    rest.put(Routes.applicationCommands(process.env.CLIENT_ID.toString()), { body: commands })
        .then(x => console.log(x))
        .catch(console.error)
})

function stringCleanUp(string: string) {
    let res = string.replaceAll(/:| |\/|'|&|,|\./g, '-').toLowerCase().substring(0, 32)
    if (res == "") return "-"
    return res
}