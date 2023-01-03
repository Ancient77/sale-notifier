import { APIApplicationCommandOptionChoice, ApplicationCommandChannelOption, ApplicationCommandOptionChannelTypesMixin, AutocompleteInteraction, CacheType, ChatInputCommandInteraction, Interaction, REST, Routes, SlashCommandBuilder } from "discord.js";
import dotenv from 'dotenv'
import { ChampionDatabase, Skin, SkinCollectionDatabase, Champion, UserCollectionDatabase } from '../database';
dotenv.config()

export let commands:any//{data:SlashCommandBuilder};
let stringCleanUpDatabase: {[key:string]:string} = {}
let unknownObject: {[key:string]:string[]} = {}
ChampionDatabase.getAll().forEach((doc) => {
    let champ = doc as unknown as Champion
    let choices:string[] = []

    SkinCollectionDatabase.getAllForChamp(champ.id).forEach(document => {
        let skin = document as unknown as Skin
        if (skin.name == undefined) console.log(skin)
        choices.push(stringCleanUp(skin.name))
        stringCleanUpDatabase[stringCleanUp(skin.name)] = skin.name
    }).then(x => {
        unknownObject[stringCleanUp(champ.name)] = choices
        
    })
    

}).then(async x => {
    //create commands here with autocomplete
    //https://discordjs.guide/slash-commands/autocomplete.html#sending-results
    
    
        commands = {
            data: new SlashCommandBuilder()
                .setName('notify-me')
                .setDescription('description')
                .addStringOption(option =>
                    option.setName('champion')
                    .setDescription('description')
                    .setRequired(true)
                    .setAutocomplete(true))
                    
                .addStringOption(option =>
                    option.setName('skin')
                    .setDescription('description')
                    .setRequired(true)
                    .setAutocomplete(true)),
            async autocomplete(interaction:AutocompleteInteraction<CacheType>){
                const focusedValue = interaction.options.getFocused(true);
                let choices:string[] = [];
                if(focusedValue.name === 'champion'){Object.entries(unknownObject).forEach(x => choices.push(stringCleanUp(x[0])))}
                if(focusedValue.name === 'skin'){unknownObject[interaction.options.getString('champion')!].forEach(x => choices.push(stringCleanUp(x)))}
                const filtered = choices.filter(choice => choice.startsWith(focusedValue.value));
                await interaction.respond(
                    filtered.map(choice => ({ name: choice, value: choice })).slice(0,25), // this might be totally wrong
                );
            },
            async execute(interaction:ChatInputCommandInteraction){
                let champ = interaction.options.getString('champion')!
                let skin = interaction.options.getString('skin')!
                let user = interaction.user
                UserCollectionDatabase.addNotify(user.id,stringCleanUpDatabase[skin]).then(x => { //not gonna work, needs to be a translation between stringcleanUp and skin
                    interaction.reply('I will notify you!')
                }) 
            }
        }
    
    



    if (process.env.TOKEN == undefined) throw new Error("no Token provided");
    if (process.env.CLIENT_ID == undefined) throw new Error("no Client ID provided");
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN)
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID.toString()), { body: [commands.data.toJSON()] })
        .catch(console.error)
})

function stringCleanUp(string: string) {
    let res = string.replaceAll(/:| |\/|'|&|,|\./g, '-').toLowerCase().substring(0, 32)
    if (res == "") return "-"
    return res
}