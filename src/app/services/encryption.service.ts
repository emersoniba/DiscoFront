import { Injectable } from '@angular/core';
import * as CryptoJS from 'crypto-js';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root'
})
export class EncryptionService {
    private secretKey: string;

    constructor() {
        if (!environment.encryptionKey) {
            throw new Error('encryptionKey no configurada en environment');
        }
        this.secretKey = environment.encryptionKey;
    }

    /**
     * Encriptar datos antes de guardar en localStorage
     */
    encrypt(data: any): string {
        try {
            const jsonString = JSON.stringify(data);
            const encrypted = CryptoJS.AES.encrypt(jsonString, this.secretKey).toString();
            return encrypted;
        } catch(error) {
                console.error('Error al encriptar:', error);
            return '';
        }
    }

    /**
     * Desencriptar datos obtenidos de localStorage
     */
    decrypt(encryptedData: string): any {
        try {
            if (!encryptedData) return null;
            const decrypted = CryptoJS.AES.decrypt(encryptedData, this.secretKey);
            const jsonString = decrypted.toString(CryptoJS.enc.Utf8);
            if (!jsonString) return null;
            return JSON.parse(jsonString);
        } catch(error) {
                        console.error('Error al desencriptar:', error);

            return null;
        }
    }

    /**
     * Encriptar solo campos sensibles (alternativa más ligera)
     */
    encryptSensitive(data: any, fieldsToEncrypt: string[]): any {
        const encryptedData = { ...data };
        fieldsToEncrypt.forEach(field => {
            if (encryptedData[field]) {
                encryptedData[field] = this.encrypt(encryptedData[field]);
            }
        });
        return encryptedData;
    }
}