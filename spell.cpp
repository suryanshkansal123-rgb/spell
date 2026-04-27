#include <iostream>
#include <fstream>
#include <string>
using namespace std;

// ---------------- TRIE NODE ----------------
struct TrieNode {
    TrieNode* children[26];
    bool isEnd;
    TrieNode() {
        isEnd = false;
        for(int i = 0; i < 26; i++)
            children[i] = NULL;
    }
};

// ---------------- TRIE CLASS ----------------
class Trie {
private:
    TrieNode* root;
public:
    Trie() { root = new TrieNode(); }

    void insert(string word) {
        TrieNode* node = root;
        for(char c : word) {
            if(!isalpha(c)) continue;
            c = tolower(c);
            int index = c - 'a';
            if(node->children[index] == NULL)
                node->children[index] = new TrieNode();
            node = node->children[index];
        }
        node->isEnd = true;
    }

    bool search(string word) {
        TrieNode* node = root;
        for(char c : word) {
            if(!isalpha(c)) continue;
            c = tolower(c);
            int index = c - 'a';
            if(node->children[index] == NULL)
                return false;
            node = node->children[index];
        }
        return node->isEnd;
    }
};

// ---------------- CLEAN WORD ----------------

string cleanWord(const string& word) {
    string cleaned = "";
    for(char c : word)
        if(isalpha(c)) cleaned += tolower(c);
    return cleaned;
}

// ---------------- MAIN ----------------
int main() {
    Trie trie;

    // -------- LOAD DICTIONARY --------
    ifstream dictFile("dictionary.txt");
    if (!dictFile) { cerr << "Cannot open dictionary.txt\n"; return 1; }
    string word;
    while (dictFile >> word) {
        string clean = cleanWord(word);
        if (!clean.empty()) trie.insert(clean);
    }
    dictFile.close();

    // -------- READ INPUT FILE --------
    ifstream inputFile("input.txt");
    if (!inputFile) { cerr << "Cannot open input.txt\n"; return 1; }

    string token;
    while (inputFile >> token) {
        string clean = cleanWord(token);
        if (clean.empty()) continue;


        if (trie.search(clean)) {
            cout << token << "|" << clean << "|Correct\n";
        } else {
            cout << token << "|" << clean << "|Incorrect\n";
        }
    }
    inputFile.close();

    return 0;
}
