const { 
    Client, GatewayIntentBits, Partials, 
    REST, Routes, SlashCommandBuilder, EmbedBuilder, 
    PermissionFlagsBits, ChannelType, ActionRowBuilder, 
    ButtonBuilder, ButtonStyle 
} = require('discord.js');

// Configuração do Cliente para o Bot de Tickets
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel]
});

// Definição do Comando do Painel
const commands = [
    new SlashCommandBuilder()
        .setName('painel-tickets')
        .setDescription('Envia o painel oficial de atendimento e suporte.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(command => command.toJSON());

// Evento: Bot Pronto
client.once('ready', async () => {
    console.log(`[TICKETS] Bot de suporte online como ${client.user.tag}`);
    
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
    try {
        console.log('[TICKETS] Carregando comando do painel...');
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands }
        );
        console.log('[TICKETS] Comando registrado com sucesso!');
    } catch (error) {
        console.error('[ERRO REGISTRO]', error);
    }
});

// Evento: Interações (Comandos e Botões)
client.on('interactionCreate', async interaction => {
    
    // 1. Enviar o Painel de Tickets
    if (interaction.isChatInputCommand() && interaction.commandName === 'painel-tickets') {
        const embed = new EmbedBuilder()
            .setTitle('🎫 CENTRAL DE ATENDIMENTO & SUPORTE')
            .setDescription('Olá! Seja muito bem-vindo ao nosso suporte oficial. 🌟\n\nPrecisa de ajuda ou quer tirar alguma dúvida? Escolha a categoria abaixo que melhor se encaixa com o seu problema para abrir um atendimento privado com a nossa equipe!\n\n📌 **Selecione uma opção abaixo:**')
            .setColor('#580A1A')
            .setFooter({ text: 'Suporte Oficial do Servidor' });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('ticket_duvidas').setLabel('Dúvidas Gerais').setEmoji('🙋').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId('ticket_compras').setLabel('Problemas com Compras').setEmoji('🛒').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('ticket_outros').setLabel('Denúncias / Outros').setEmoji('⚠️').setStyle(ButtonStyle.Danger)
        );

        await interaction.channel.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: '✅ Painel de tickets gerado com sucesso!', ephemeral: true });
    }

    // 2. Cliques nos Botões das Categorias
    if (interaction.isButton()) {
        const { customId, user, guild } = interaction;

        if (customId === 'ticket_duvidas' || customId === 'ticket_compras' || customId === 'ticket_outros') {
            await interaction.deferReply({ ephemeral: true });

            let prefixo = '';
            let tituloEmbed = '';
            let descEmbed = '';
            let corEmbed = '#580A1A';

            if (customId === 'ticket_duvidas') {
                prefixo = '🙋・duvidas';
                tituloEmbed = '🙋 CATEGORIA: DÚVIDAS GERAIS';
                descEmbed = `Olá ${user}! Seu ticket de dúvidas foi aberto com sucesso. 💬✨\n\nPor favor, já vá digitando a sua dúvida com o máximo de detalhes possível para que a nossa equipe possa te responder de forma rápida!\n\n⏳ *Um de nossos moderadores irá te atender em breve.*`;
                corEmbed = '#2ecc71'; 
            } else if (customId === 'ticket_compras') {
                prefixo = '🛒・compras';
                tituloEmbed = '🛒 CATEGORIA: PROBLEMAS COM COMPRAS';
                descEmbed = `Olá ${user}! Este é o canal privado para resolver problemas ou dúvidas sobre produtos e compras. 🛒🔥\n\n⚠️ **Para agilizar o seu atendimento, envie:**\n> • O nome do produto comprado\n> • O ID da transação ou o comprovante de pagamento\n\n🛡️ *Nossa equipe de gerência já foi notificada.*`;
                corEmbed = '#3498db'; 
            } else if (customId === 'ticket_outros') {
                prefixo = '⚠️・outros';
                tituloEmbed = '⚠️ CATEGORIA: DENÚNCIAS / OUTROS';
                descEmbed = `Olá ${user}! Canal aberto para denúncias, parcerias ou assuntos gerais. 🛡️⚡\n\nPor favor, envie todas as informações, prints ou explicações do seu caso abaixo.\n\n🚫 *Lembre-se: Falsas denúncias resultam em punição.*`;
                corEmbed = '#e74c3c'; 
            }

            // Formatação do nome para checar canais existentes
            const nomeCanalBusca = `${prefixo}-${user.username}`.toLowerCase().replace(/[\s・]/g, '-');
            const canalExistente = guild.channels.cache.find(c => c.name === nomeCanalBusca);

            // Alerta pesado se já tiver ticket aberto
            if (canalExistente) {
                return interaction.editReply({ 
                    content: `🛑🖐️ **ALERTA MÁXIMA!** 🖐️🛑\n\n🚨 Ei, ${user}! Você **JÁ POSSUI** um atendimento ativo e aberto nesta categoria! ${canalExistente} ❌\n\n👉 Por motivos de segurança e organização, nosso sistema não permite abrir múltiplos tickets idênticos ao mesmo tempo! 🛡️🤖\n\n📌 Por favor, termine o seu processo atual ou feche o atendimento antigo antes de tentar abrir um novo! ⏳🔥`
                });
            }

            // Criar o canal de ticket privado
            const canalTicket = await guild.channels.create({
                name: `${prefixo}-${user.username}`,
                type: ChannelType.GuildText,
                permissionOverwrites: [
                    { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                    { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
                    { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks] }
                ]
            });

            const embedBoasVindas = new EmbedBuilder()
                .setTitle(tituloEmbed)
                .setDescription(descEmbed)
                .setColor(corEmbed)
                .setTimestamp();

            const rowFechar = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('fechar_ticket').setLabel('Fechar Ticket').setEmoji('❌').setStyle(ButtonStyle.Danger)
            );

            await canalTicket.send({ content: `${user} | Suporte Notificado 🔔`, embeds: [embedBoasVindas], components: [rowFechar] });
            await interaction.editReply({ content: `✅ Seu ticket foi criado com sucesso em ${canalTicket}` });
        }

        // 3. Botão de Fechar o Ticket (Apaga após 5 segundos)
        if (customId === 'fechar_ticket') {
            await interaction.reply({ content: '⚠️ **Este ticket de suporte será permanentemente deletado em 5 segundos...** 🕒' });
            setTimeout(() => {
                interaction.channel.delete().catch(() => {});
            }, 5000);
        }
    }
});

// Evitar quedas do bot
process.on('unhandledRejection', error => {
    console.error('Unhandled promise rejection:', error);
});

// ==========================================
// INICIALIZAÇÃO DO BOT
// ==========================================
require("dotenv").config();
const TOKEN = process.env.TOKEN;
client.login(TOKEN);