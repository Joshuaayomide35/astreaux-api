const textract = require('textract');
const XLSX = require('xlsx');
const pdf = require('pdf-parse');
const fs = require('node:fs');

/**
 * ImportService
 * Service for extracting text from various file types using a factory pattern.
 */
class ImportService {
  /**
   * Factory method to select the appropriate extractor based on file type.
   * @param {string} fileExtension - File extension (e.g., "txt", "docx").
   * @returns {Function} - Function to process the file and extract text.
   */
  static getExtractor(fileExtension) {
    const extractors = {
      txt: ImportService.extractTextFromTxt,
      json: ImportService.extractTextFromTxt,
      doc: ImportService.extractTextFromDoc,
      docx: ImportService.extractTextFromDoc,
      xls: ImportService.extractTextFromExcel,
      xlsx: ImportService.extractTextFromExcel,
      csv: ImportService.extractTextFromCsv,
      pdf: ImportService.extractTextFromPdf,
    };

    if (!extractors[fileExtension]) {
      throw new Error(`Unsupported file type: ${fileExtension}`);
    }

    return extractors[fileExtension];
  }

  /**
   * Main method to process a file and extract text.
   * @param {Buffer} fileBuffer - The file as a Buffer.
   * @param {string} fileName - The name of the file (for determining file type).
   * @returns {Promise<string>} - Extracted text from the file.
   */
  static async extractTextFromFile(fileBuffer, fileName) {
    const fileExtension = fileName.split('.').pop().toLowerCase();
    const extractor = ImportService.getExtractor(fileExtension);

    return extractor(fileBuffer, fileName);
  }

  /**
   * Extracts text from plain text files.
   * @param {Buffer} fileBuffer - The file as a Buffer.
   * @returns {Promise<string>} - Extracted text.
   */
  static async extractTextFromTxt(fileBuffer) {
    return fileBuffer.toString('utf-8');
  }

  /**
   * Extracts text from Word files (.doc, .docx).
   * @param {Buffer} fileBuffer - The file as a Buffer.
   * @param {string} fileName - The name of the file.
   * @returns {Promise<string>} - Extracted text.
   */
  static async extractTextFromDoc(fileBuffer, fileName) {
    return new Promise((resolve, reject) => {
      textract.fromBufferWithName(fileName, fileBuffer, (err, text) => {
        if (err) {
          reject(
            new Error(`Failed to extract text from Word file: ${err.message}`)
          );
        } else {
          resolve(text || '');
        }
      });
    });
  }

  /**
   * Extract text from a CSV file using Node.js native libraries.
   * @param {Buffer} fileBuffer - The file as a Buffer.
   * @returns {Promise<string>} - Extracted text.
   */
  static async extractTextFromCsv(fileBuffer) {
    const csvText = fileBuffer.toString();
    const lines = csvText.split('\n');

    if (lines.length === 0) {
      throw new Error('CSV file is empty');
    }

    const extractedText = lines.filter((line) => line.trim()).join('\n');

    return extractedText.trim();
  }

  /**
   * Extract text from a PDF file.
   * @param {Buffer} fileBuffer - The file as a Buffer.
   * @returns {Promise<string>} - Extracted text.
   */
  static async extractTextFromPdf(fileBuffer) {
    try {
      const data = await pdf(fileBuffer);
      return data.text.trim();
    } catch (error) {
      throw new Error(`Error processing PDF file: ${error.message}`);
    }
  }

  /**
   * Extracts text from Excel files (.xls, .xlsx).
   * @param {Buffer} fileBuffer - The file as a Buffer.
   * @returns {Promise<string>} - Extracted text.
   */
  static async extractTextFromExcel(fileBuffer) {
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    let text = '';

    workbook.SheetNames.forEach((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const sheetData = XLSX.utils.sheet_to_csv(sheet, { header: 1 });
      text += `${sheetName}:\n${sheetData}\n`;
    });

    return text.trim();
  }

  static async processFile(file) {
    const fileBuffer = fs.readFileSync(file.path);
    fs.rmSync(file.path);
    const extractedText = await ImportService.extractTextFromFile(
      fileBuffer,
      file.originalname
    );
    if (!extractedText || extractedText.length === 0)
      throw new Error(
        'No text extracted from the file. File may be empty or unsupported.'
      );
    // if (extractedText.length > maxLen)
    //   throw new Error(
    //     `Text length exceeds the maximum limit (${maxLen} symbols, exists ${extractedText.length} symbols)`
    //   );
    return extractedText;
  }
}

module.exports = ImportService;
