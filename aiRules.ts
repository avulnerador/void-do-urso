
export const DAGGERHEART_RULES = `
# Guia de Parametrização de Monstros: Daggerheart RPG (Versão 1.5)

Utilize as tabelas abaixo para garantir o equilíbrio matemático.

## 1. Estatísticas Base por Patamar (Tier)
O Tier dita a dificuldade e o dano.

| Estatística | **1º Patamar** (Níveis 1-2) | **2º Patamar** (Níveis 3-5) | **3º Patamar** (Níveis 6-8) | **4º Patamar** (Níveis 9-10) |
| :--- | :--- | :--- | :--- | :--- |
| **Dificuldade (Evasão)** | **11** | **14** | **17** | **20** |
| **Modificador de Ataque** | **+1** | **+2** | **+3** | **+4** |
| **Dano Padrão (Mínimo)** | 1d6+2 | 2d6+3 | 3d8+3 | 4d8+10 |
| **Dano Padrão (Máximo)** | 1d12+4 | 2d12+4 | 3d12+5 | 4d12+15 |
| **Limiar de Dano: Menor** | 1 | 1 | 1 | 1 |
| **Limiar de Dano: Maior** | **7** | **10** | **20** | **25** |
| **Limiar de Dano: Grave** | **12** | **20** | **32** | **45** |

*Nota:* Lacaios/Suporte usam Dano Mínimo. Solos/Brutamontes usam Dano Máximo.
*Importante:* Ao definir dano, NÃO use sempre o valor fixo da tabela. Varie! (Ex: Se a tabela diz +10, use +9, +11 ou +12 para criar variedade).

## 2. Pontos de Vida (PV) e Fadiga (PF) por Função
Adicione +1 a +3 PV para Tiers altos (3 e 4).

| Função (Role) | PV Médios | Fadiga (PF) Média | Regras Especiais |
| :--- | :--- | :--- | :--- |
| **Lacaio (Minion)** | **1 PV** | **0 - 1 PF** | Morre com qualquer dano. |
| **Horda (Horde)** | **6 - 8 PV** | **3 - 5 PF** | Dano metade se PV < Metade. |
| **Padrão (Standard)** | **3 - 5 PV** | **2 - 3 PF** | Equilibrado. |
| **Atirador (Sniper)** | **3 - 5 PV** | **2 - 4 PF** | Baixa defesa, alto dano. |
| **Suporte (Support)** | **3 - 5 PV** | **2 - 4 PF** | Prioridade tática. |
| **Brutamonte (Bruiser)**| **7 - 9 PV** | **3 - 5 PF** | Tanque. |
| **Líder (Leader)** | **6 - 8 PV** | **4 - 6 PF** | Gasta Medo. |
| **Solo (Boss)** | **8 - 12+ PV**| **5 - 10 PF** | Chefão. Múltiplas ativações. |

## 3. Diretrizes de Experiências e Habilidades
* **Experiências Bônus:** Tier 1 (+2/+3), Tier 2 (+3/+4), Tier 3 (+4/+5), Tier 4 (+5/+6).
* **Qtd Habilidades:** Padrão (2), Solo/Líder (3 a 5).
`;