// Habilidades Especiais que cada Arquétipo adiciona automaticamente à ficha.
// Quando "acoes" não é informado, a habilidade é "Passiva" e o custo de Determinação fica em branco.
// Para mudar ou adicionar habilidades, basta editar esta lista.
//
// "efeito" (opcional) = o que a habilidade muda na ficha enquanto estiver presente:
//   condicaoRemove: [...]  -> remove da Condição as caixas com esses nomes (Cansado, Ferido, K.O)
//   condicaoAdicionais: N  -> a Condição ganha N caixas "Extra" (à esquerda de Cansado)
//   condicaoExpansivel     -> aparece um "+" para adicionar caixas "Extra" (máximo 10 caixas no total)
const HABILIDADES_ARQUETIPO = {
  'Brutamonte': [
    { nome: 'Força Implacável',
      descricao: 'A primeira rolagem de Dano do Brutamonte em cada Turno é feita com Vantagem.' },
  ],

  'Capanga': [
    { nome: 'Vida Bandida',
      descricao: 'Um Capanga é nocauteado ao sofrer qualquer quantidade de Dano. Ele não possui e nem marca Condições.' },
    { nome: 'Direto ao Ponto',
      descricao: 'Capangas têm apenas uma Ação por Turno',
      efeito: { condicaoRemove: ['Cansado', 'Ferido'] } },
  ],

  'Chefão': [
    { nome: 'Ação de Chefão',
      descricao: 'Além de suas Ações normais, um Chefão pode realizar 1 Ação ao final do Turno de cada Herói durante o Combate' },
  ],

  'Furtivo': [
    { nome: 'Golpe Furtivo',
      descricao: 'Se esta Ameaça atacar um alvo desprevenido, o Ataque causa +1 Dado de Dano Adicional.' },
    { nome: 'Sombra Silenciosa',
      descricao: 'A Ameaça tem Vantagem em Testes de Agilidade feitos para se esgueirar ou se esconder.' },
  ],

  'General': [
    { nome: 'Movimento Tático',
      descricao: 'No início de seu Turno, o General pode mover um aliado em 1 de Alcance.' },
    { nome: 'Quem Te Deixou Descansar?',
      descricao: 'Uma vez por Edição, o General escolhe um aliado (que não seja um Capanga) que tenha marcado K.O. Esse aliado desmarca essa Condição.' },
  ],

  'Gênio': [
    { nome: 'Tudo Como Planejado',
      descricao: 'Uma vez por Cena, quando for alvo de um Ataque, o Gênio pode declarar que tudo saiu exatamente como planejado, anulando completamente o Ataque.' },
    { nome: 'Conhecimento Prático',
      descricao: 'No início de uma Cena, o Gênio pode escolher uma habilidade de qualquer Conhecimento. Ele ganha essa habilidade até o final da Cena.' },
  ],

  'Gigante': [
    { nome: 'Passos Titânicos',
      descricao: 'O Gigante pode se mover duas Zonas com uma única Ação de Movimento.' },
    { nome: 'Pisotear',
      descricao: 'Uma vez por Rodada, o Gigante pode gastar duas Ações para reduzir o Nível de Integridade da cidade em 1.' },
    { nome: 'Resistência de Gigante',
      descricao: 'O Gigante tem Vantagem em Testes contra efeito' },
  ],

  'Grupo': [
    { nome: 'Em Todo Lugar Ao Mesmo Tempo',
      descricao: 'Um enxame de abelhas mutantes ou um exército de andróides ocupa uma área considerável. A partir do ponto central do Grupo, ele pode se estender por uma distância Próxima, Afastada ou Distante, e pode até ocupar Zonas inteiras.' },
    { nome: 'Determinação Compartilhada',
      descricao: 'Um Grupo ganha Determinação adicional conforme a área que ocupa.\n' +
        '• Área Próxima: Determinação ×3\n' +
        '• Área Afastada: Determinação ×4\n' +
        '• Área Distante: Determinação ×5\n' +
        '• Zona Inteira: Determinação ×10' },
    { nome: 'Saraivada de Golpes',
      descricao: 'Um Grupo atinge todos os alvos dentro da área que ocupa com seus Ataques.' },
    { nome: 'Dano Grupal',
      descricao: 'Enquanto o Grupo tiver mais da metade de sua Determinação total restante, seu Dado de Dano aumenta em um grau acima do valor normal para seu Tier.' },
    { nome: 'Baixas na Linha de Frente',
      descricao: 'Sempre que um Grupo perde metade de sua Determinação, reduza a área que ocupa em uma categoria. Toda vez que perderem novamente metade da Determinação restante, aplique esta regra de novo. Se isso reduzir a área abaixo de Próximo, ele deixa de funcionar como um Grupo: perde a Determinação Compartilhada e a Saraivada de Golpes, e seus últimos membros passam a ser tratados como uma Ameaça comum com a Determinação base de seu Tier pelo resto da Cena.' },
  ],

  'Monstro Imortal': [
    { nome: 'Não Fica no Chão',
      descricao: 'Na primeira vez que o Monstro Imortal recebe a Condição K.O. em uma Cena de Combate, ele se levanta novamente no início da próxima Rodada com metade de sua Determinação total e a Caixa da Condição K.O. desmarcada.' },
  ],

  'Predador': [
    { nome: 'Marcado para Morrer',
      descricao: 'No início de uma Cena, o Predador marca um alvo. Até o final dessa Cena, o Predador tem Vantagem nas jogadas de Ataque feitas contra esse alvo.' },
  ],

  'Vilão': [
    { nome: 'Vilão',
      descricao: 'O Vilão ganha 1 Ação que não conta para o limite de Ações da Rodada ao final do Turno de cada Herói. Se ele também for um Chefão, ele recebe uma Ação adicional em seu próprio Turno.' },
    { nome: 'Duro na Queda',
      descricao: 'As Caixas de Condição de um Vilão aumentam para 2, mais uma para cada Herói que ele enfrenta (assim, ao enfrentar 4 Heróis, ele tem 6 Caixas de Condição). O limite é 10.',
      efeito: { condicaoAdicionais: 2, condicaoExpansivel: true } },
  ],
};
